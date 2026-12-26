import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import bcrypt from "bcryptjs";
import { and, eq, inArray } from "drizzle-orm";
import {
  coursesTable,
  db,
  notificationsTable,
  pool,
  progressTable,
  usersTable,
} from "@workspace/db";
import app from "../src/app";
import {
  expiryReminderPhase,
  runTrainingExpiryNotifications,
} from "../src/lib/training-expiry-notifications";
import {
  setEmailSenderForTesting,
  type EmailDelivery,
} from "../src/lib/email";

const suffix = `${process.pid}-${Date.now()}`;
const pin = "731946";
const now = new Date("2026-06-01T12:00:00.000Z");
let server: Server;
let baseUrl: string;
let adminId: number;
let managerId: number;
let workerId: number;
let noExpiryWorkerId: number;
let practicalCourseId: number;
let practicalNoExpiryCourseId: number;
let tierOneCourseId: number;
let tierTwoCourseId: number;
let tierNoExpiryCourseId: number;
const retryCourseIds: number[] = [];
let adminCookie = "";
let managerCookie = "";
const emailDeliveries: EmailDelivery[] = [];

async function createUser(name: string, role: string, managesCarers = false): Promise<number> {
  const [user] = await db.insert(usersTable).values({
    name,
    email: `expiry-reminder-${name.toLowerCase().replaceAll(" ", "-")}-${suffix}@example.test`,
    role,
    managesCarers,
    pinHash: await bcrypt.hash(pin, 4),
    requiresPinChange: false,
  }).returning({ id: usersTable.id });
  assert.ok(user);
  return user.id;
}

async function createCourse(title: string, options: {
  requiresCompetency?: boolean;
  deliveryMode?: string;
} = {}): Promise<number> {
  const [course] = await db.insert(coursesTable).values({
    title: `${title} ${suffix}`,
    category: "Reminder test",
    status: "published",
    requiresCompetency: options.requiresCompetency ?? false,
    deliveryMode: options.deliveryMode ?? "external",
  }).returning({ id: coursesTable.id });
  assert.ok(course);
  return course.id;
}

async function login(userId: number): Promise<string> {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-proto": "https",
    },
    body: JSON.stringify({ userId, pin }),
  });
  assert.equal(response.status, 200);
  const setCookie = response.headers.get("set-cookie");
  assert.ok(setCookie);
  return setCookie.split(";", 1)[0];
}

before(async () => {
  setEmailSenderForTesting(async (delivery) => {
    emailDeliveries.push(delivery);
    return {};
  });
  adminId = await createUser("Expiry Admin", "admin");
  managerId = await createUser("Expiry Manager", "trainee", true);
  await db.update(usersTable)
    .set({ emailNotifications: true })
    .where(eq(usersTable.id, managerId));
  workerId = await createUser("Expiry Worker", "trainee");
  noExpiryWorkerId = await createUser("No Expiry Worker", "trainee");

  practicalCourseId = await createCourse("Practical medication assessment", {
    requiresCompetency: true,
    deliveryMode: "blended",
  });
  practicalNoExpiryCourseId = await createCourse("Practical moving assessment", {
    requiresCompetency: true,
    deliveryMode: "blended",
  });
  tierOneCourseId = await createCourse("Oliver McGowan Tier 1", { deliveryMode: "external" });
  tierTwoCourseId = await createCourse("Oliver McGowan Tier 2", { deliveryMode: "external" });
  tierNoExpiryCourseId = await createCourse("External course without renewal", { deliveryMode: "external" });

  const reviewDate = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
  const initialTierOneRenewal = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  await db.insert(progressTable).values([
    {
      userId: workerId,
      courseId: practicalCourseId,
      status: "completed",
      progressPercent: 100,
      completedAt: new Date("2025-01-01T00:00:00.000Z"),
      competencyConfirmedAt: new Date("2025-01-02T00:00:00.000Z"),
      competencyExpiresAt: reviewDate,
      competencyEvidence: "PRIVATE ASSESSMENT NOTES MUST NOT APPEAR IN ALERTS",
    },
    {
      userId: noExpiryWorkerId,
      courseId: practicalNoExpiryCourseId,
      status: "completed",
      progressPercent: 100,
      completedAt: new Date("2025-01-01T00:00:00.000Z"),
      competencyConfirmedAt: new Date("2025-01-02T00:00:00.000Z"),
      competencyExpiresAt: null,
    },
    {
      userId: workerId,
      courseId: tierOneCourseId,
      status: "completed",
      progressPercent: 100,
      completedAt: new Date("2025-01-01T00:00:00.000Z"),
      completionSource: "external",
      renewalDate: initialTierOneRenewal,
      externalEvidence: "Private certificate filing note",
    },
    {
      userId: workerId,
      courseId: tierTwoCourseId,
      status: "completed",
      progressPercent: 100,
      completedAt: new Date("2025-01-01T00:00:00.000Z"),
      completionSource: "external",
      renewalDate: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      externalEvidence: "Private provider note",
    },
    {
      userId: noExpiryWorkerId,
      courseId: tierNoExpiryCourseId,
      status: "completed",
      progressPercent: 100,
      completedAt: new Date("2025-01-01T00:00:00.000Z"),
      completionSource: "external",
      renewalDate: null,
    },
  ]);

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  adminCookie = await login(adminId);
  managerCookie = await login(managerId);
});

after(async () => {
  setEmailSenderForTesting(undefined);
  if (server) {
    await new Promise<void>((resolve) =>
      server.close(() => resolve()),
    );
  }
  const courseIds = [
    practicalCourseId,
    practicalNoExpiryCourseId,
    tierOneCourseId,
    tierTwoCourseId,
    tierNoExpiryCourseId,
    ...retryCourseIds,
  ].filter(Boolean);
  if (courseIds.length > 0) {
    await db.delete(notificationsTable).where(and(
      eq(notificationsTable.type, "training_expiry"),
      inArray(notificationsTable.userId, [adminId, managerId]),
    ));
    await db.delete(progressTable).where(inArray(progressTable.courseId, courseIds));
    await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
  }
  const userIds = [adminId, managerId, workerId, noExpiryWorkerId].filter(Boolean);
  if (userIds.length > 0) {
    await db.delete(usersTable).where(inArray(usersTable.id, userIds));
  }
  await pool.end();
});

test("reminder timing excludes blank dates and separates due-soon from overdue", () => {
  assert.equal(expiryReminderPhase(null, now), null);
  assert.equal(
    expiryReminderPhase(new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000), now),
    null,
  );
  assert.equal(
    expiryReminderPhase(new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), now),
    "due_soon",
  );
  assert.equal(expiryReminderPhase(now, now), "overdue");
  assert.equal(
    expiryReminderPhase(new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000), now, 30),
    null,
  );
  assert.equal(
    expiryReminderPhase(new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000), now, 60),
    "due_soon",
  );
  assert.equal(
    expiryReminderPhase(new Date(now.getTime() - 1), now, 60),
    "overdue",
    "changing the lead time must not affect overdue alerts",
  );
});

test("scheduled reminders deduplicate, update when dates change, and go overdue", async () => {
  assert.equal(await runTrainingExpiryNotifications(now, [adminId, managerId]), 3);
  assert.equal(emailDeliveries.length, 3);
  assert.equal(new Set(emailDeliveries.map((delivery) => delivery.to)).size, 1);
  const [adminRecipient] = await db
    .select({ email: usersTable.email })
    .from(usersTable)
    .where(eq(usersTable.id, adminId));
  assert.ok(adminRecipient);
  assert.ok(emailDeliveries.every((delivery) => delivery.to === adminRecipient.email));
  assert.match(emailDeliveries.map((delivery) => delivery.subject).join(" "), /Practical assessment review/);
  assert.match(emailDeliveries.map((delivery) => delivery.subject).join(" "), /Official training renewal/);
  assert.ok(process.env.TRAINING_APP_URL);
  const practicalEmailUrl =
    new URL(`/training-matrix?userId=${workerId}&courseId=${practicalCourseId}&evidence=competency`, process.env.TRAINING_APP_URL).toString();
  const officialRenewalEmailUrl =
    new URL(`/training-matrix?userId=${workerId}&courseId=${tierOneCourseId}&evidence=external`, process.env.TRAINING_APP_URL).toString();
  const practicalEmail = emailDeliveries.find((delivery) =>
    delivery.subject.includes("Practical assessment review"),
  );
  const officialRenewalEmail = emailDeliveries.find((delivery) =>
    delivery.subject.includes("Official training renewal due soon"),
  );
  assert.ok(practicalEmail);
  assert.ok(officialRenewalEmail);
  assert.ok(practicalEmail.text.includes(practicalEmailUrl));
  assert.ok(practicalEmail.html.includes(practicalEmailUrl.replaceAll("&", "&amp;")));
  assert.ok(officialRenewalEmail.text.includes(officialRenewalEmailUrl));
  assert.ok(officialRenewalEmail.html.includes(officialRenewalEmailUrl.replaceAll("&", "&amp;")));
  assert.equal(
    emailDeliveries.some((delivery) =>
      delivery.text.includes("PRIVATE ASSESSMENT NOTES")
      || delivery.text.includes("Private provider note")
      || delivery.html.includes("PRIVATE ASSESSMENT NOTES")
      || delivery.html.includes("Private provider note")),
    false,
  );

  const adminNotifications = await db.select().from(notificationsTable).where(and(
    eq(notificationsTable.userId, adminId),
    eq(notificationsTable.type, "training_expiry"),
  ));
  assert.equal(adminNotifications.length, 3);
  assert.equal(await runTrainingExpiryNotifications(now, [adminId, managerId]), 0);
  assert.equal(emailDeliveries.length, 3, "a repeated scheduled run must not resend reminder emails");

  const practical = adminNotifications.find((item) =>
    (item.metadata as Record<string, unknown> | null)?.kind === "practical_review",
  );
  assert.ok(practical);
  assert.match(practical.title, /Practical assessment review due soon/);
  assert.equal(practical.message.includes("PRIVATE ASSESSMENT NOTES"), false);
  const practicalMetadata = practical.metadata as Record<string, unknown>;
  assert.equal(
    practicalMetadata.actionUrl,
    `/training-matrix?userId=${workerId}&courseId=${practicalCourseId}&evidence=competency`,
  );

  await db.update(usersTable)
    .set({ emailNotifications: false })
    .where(eq(usersTable.id, adminId));

  const tierOne = adminNotifications.find((item) =>
    (item.metadata as Record<string, unknown> | null)?.courseId === tierOneCourseId,
  );
  const tierTwo = adminNotifications.find((item) =>
    (item.metadata as Record<string, unknown> | null)?.courseId === tierTwoCourseId,
  );
  assert.ok(tierOne);
  assert.ok(tierTwo);
  assert.match(tierOne.title, /Official training renewal due soon/);
  assert.match(tierTwo.title, /Official training renewal overdue/);
  assert.notEqual(tierOne.id, tierTwo.id);

  const nextRenewalDate = new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000);
  await db.update(progressTable)
    .set({ renewalDate: nextRenewalDate })
    .where(and(eq(progressTable.userId, workerId), eq(progressTable.courseId, tierOneCourseId)));
  assert.equal(await runTrainingExpiryNotifications(now, [adminId, managerId]), 1);

  const afterDateChange = await db.select().from(notificationsTable).where(and(
    eq(notificationsTable.userId, adminId),
    eq(notificationsTable.type, "training_expiry"),
  ));
  assert.equal(afterDateChange.length, 3, "the unread reminder for the old date should be replaced");
  const updatedTierOne = afterDateChange.find((item) =>
    (item.metadata as Record<string, unknown> | null)?.courseId === tierOneCourseId,
  );
  assert.ok(updatedTierOne);
  assert.equal(
    (updatedTierOne.metadata as Record<string, unknown>).dueDate,
    nextRenewalDate.toISOString().slice(0, 10),
  );

  const nextPracticalReviewDate = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
  await db.update(progressTable)
    .set({ competencyExpiresAt: nextPracticalReviewDate })
    .where(and(eq(progressTable.userId, workerId), eq(progressTable.courseId, practicalCourseId)));
  assert.equal(await runTrainingExpiryNotifications(now, [adminId, managerId]), 1);
  const afterPracticalDateChange = await db.select().from(notificationsTable).where(and(
    eq(notificationsTable.userId, adminId),
    eq(notificationsTable.type, "training_expiry"),
  ));
  assert.equal(afterPracticalDateChange.length, 3);
  const updatedPractical = afterPracticalDateChange.find((item) =>
    (item.metadata as Record<string, unknown> | null)?.courseId === practicalCourseId,
  );
  assert.ok(updatedPractical);
  assert.equal(
    (updatedPractical.metadata as Record<string, unknown>).dueDate,
    nextPracticalReviewDate.toISOString().slice(0, 10),
  );

  const afterExpiry = new Date(nextRenewalDate.getTime() + 1);
  assert.equal(await runTrainingExpiryNotifications(afterExpiry, [adminId, managerId]), 2);
  assert.equal(await runTrainingExpiryNotifications(afterExpiry, [adminId, managerId]), 0);
  const finalTierOne = await db.select().from(notificationsTable).where(and(
    eq(notificationsTable.userId, adminId),
    eq(notificationsTable.type, "training_expiry"),
  ));
  assert.ok(finalTierOne.some((item) =>
    (item.metadata as Record<string, unknown> | null)?.courseId === tierOneCourseId
      && (item.metadata as Record<string, unknown>).phase === "overdue",
  ));
  assert.equal(emailDeliveries.length, 3, "admins who opt out do not receive subsequent emails");
});

test("only authorized administrators receive reminders through their own feed", async () => {
  assert.equal(await runTrainingExpiryNotifications(now, [adminId, managerId]), 0);
  const adminResponse = await fetch(`${baseUrl}/api/notifications`, {
    headers: { cookie: adminCookie, "x-forwarded-proto": "https" },
  });
  const managerResponse = await fetch(`${baseUrl}/api/notifications`, {
    headers: { cookie: managerCookie, "x-forwarded-proto": "https" },
  });
  assert.equal(adminResponse.status, 200);
  assert.equal(managerResponse.status, 200);
  const adminFeed = await adminResponse.json() as Array<{ type: string }>;
  const managerFeed = await managerResponse.json() as Array<{ type: string }>;
  assert.ok(adminFeed.some((item) => item.type === "training_expiry"));
  assert.equal(managerFeed.some((item) => item.type === "training_expiry"), false);
});

test("temporary delivery failures retry once per reminder while permanent failures and opt-outs stop", async () => {
  await db.update(usersTable)
    .set({ emailNotifications: true })
    .where(eq(usersTable.id, adminId));

  const temporaryCourseId = await createCourse("Temporary delivery failure");
  const permanentCourseId = await createCourse("Permanent delivery failure");
  const optedOutCourseId = await createCourse("Opted-out delivery retry");
  retryCourseIds.push(temporaryCourseId, permanentCourseId, optedOutCourseId);
  const renewalDate = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  await db.insert(progressTable).values([temporaryCourseId, permanentCourseId, optedOutCourseId].map((courseId) => ({
    userId: workerId,
    courseId,
    status: "completed",
    progressPercent: 100,
    completedAt: new Date("2025-01-01T00:00:00.000Z"),
    completionSource: "external",
    renewalDate,
  })));

  let providerCalls = 0;
  let temporaryAttempts = 0;
  const temporaryIdempotencyKeys: Array<string | undefined> = [];
  setEmailSenderForTesting(async (delivery, options) => {
    providerCalls += 1;
    if (delivery.text.includes("Temporary delivery failure")) {
      temporaryAttempts += 1;
      temporaryIdempotencyKeys.push(options?.idempotencyKey);
      return { error: { statusCode: 503, message: "temporarily unavailable" } };
    }
    if (delivery.text.includes("Permanent delivery failure")) {
      return { error: { statusCode: 400, message: "invalid recipient" } };
    }
    return { error: { statusCode: 503, message: "temporary outage" } };
  });
  assert.equal(await runTrainingExpiryNotifications(now, [adminId]), 3);
  assert.equal(providerCalls, 3);

  const findReminder = async (courseId: number) => {
    const matches = await db.select().from(notificationsTable).where(and(
      eq(notificationsTable.userId, adminId),
      eq(notificationsTable.type, "training_expiry"),
    ));
    return matches.find((notification) =>
      (notification.metadata as Record<string, unknown> | null)?.courseId === courseId,
    );
  };

  const temporaryReminder = await findReminder(temporaryCourseId);
  assert.ok(temporaryReminder);
  const firstDelivery = (temporaryReminder.metadata as Record<string, any>).emailDelivery;
  assert.equal(firstDelivery.status, "retryable_failure");
  assert.equal(firstDelivery.attempts, 1);
  assert.equal(await runTrainingExpiryNotifications(now, [adminId]), 0);
  assert.equal(providerCalls, 3, "a retry before its backoff expires must not send again");

  const retryAt = new Date(firstDelivery.nextAttemptAt);
  const optedOutReminder = await findReminder(optedOutCourseId);
  assert.ok(optedOutReminder);
  const optedOutMetadata = optedOutReminder.metadata as Record<string, any>;
  await db.update(notificationsTable).set({
    metadata: {
      ...optedOutMetadata,
      emailDelivery: {
        ...optedOutMetadata.emailDelivery,
        nextAttemptAt: new Date(retryAt.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
    },
  }).where(eq(notificationsTable.id, optedOutReminder.id));
  setEmailSenderForTesting(async (_delivery, options) => {
    providerCalls += 1;
    temporaryAttempts += 1;
    temporaryIdempotencyKeys.push(options?.idempotencyKey);
    return {};
  });
  assert.equal(
    await runTrainingExpiryNotifications(new Date(retryAt.getTime() + 1), [adminId]),
    0,
    "retrying an existing reminder must not create a duplicate notification",
  );
  assert.equal(providerCalls, 4);
  assert.ok(temporaryIdempotencyKeys[0]);
  assert.equal(temporaryIdempotencyKeys[0], temporaryIdempotencyKeys[1]);
  const deliveredReminder = await findReminder(temporaryCourseId);
  assert.equal(
    (deliveredReminder?.metadata as Record<string, any>).emailDelivery.status,
    "sent",
  );

  const permanentReminder = await findReminder(permanentCourseId);
  assert.ok(permanentReminder);
  assert.equal(
    (permanentReminder.metadata as Record<string, any>).emailDelivery.status,
    "permanent_failure",
  );
  const callsBeforePermanentCheck = providerCalls;
  await runTrainingExpiryNotifications(new Date(now.getTime() + 24 * 60 * 60 * 1000), [adminId]);
  assert.equal(providerCalls, callsBeforePermanentCheck);

  await db.update(usersTable)
    .set({ emailNotifications: false })
    .where(eq(usersTable.id, adminId));
  const attemptsBeforeOptOut = providerCalls;
  await runTrainingExpiryNotifications(new Date(retryAt.getTime() + 2 * 24 * 60 * 60 * 1000), [adminId]);
  assert.equal(providerCalls, attemptsBeforeOptOut);
  const optedOutAfterRetry = await findReminder(optedOutCourseId);
  assert.equal(
    (optedOutAfterRetry?.metadata as Record<string, any>).emailDelivery.status,
    "skipped",
  );
  assert.equal(await runTrainingExpiryNotifications(now, [managerId]), 0);
});
