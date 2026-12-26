import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import { db, pool, usersTable, coursesTable, quizzesTable, progressTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import app from "../src/app";

const suffix = `${process.pid}-${Date.now()}`;
const pin = "571839";
let server: Server;
let url: string;
let adminCookie = "";
let staffCookie = "";
let courseId = 0;
let staffId = 0;
let adminId = 0;

async function request(path: string, cookie: string, body?: unknown) {
  return fetch(`${url}${path}`, {
    method: "POST",
    headers: { ...(cookie ? { cookie } : {}), "content-type": "application/json", "x-forwarded-proto": "https" },
    body: JSON.stringify(body ?? {}),
  });
}

before(async () => {
  const pinHash = await bcrypt.hash(pin, 4);
  const users = await db.insert(usersTable).values([
    { name: "External training test carer", email: `external-carer-${suffix}@example.test`, role: "trainee", pinHash },
    { name: "External training test admin", email: `external-admin-${suffix}@example.test`, role: "admin", pinHash },
  ]).returning({ id: usersTable.id });
  [staffId, adminId] = users.map(u => u.id);
  const [course] = await db.insert(coursesTable).values({
    title: `External training test ${suffix}`, category: "Test", status: "published",
  }).returning({ id: coursesTable.id });
  courseId = course.id;
  await db.insert(quizzesTable).values({
    courseId, passingScore: 90,
    questions: [{ questionText: "Example?", options: ["Yes", "No"], correctAnswer: 0 }],
  });
  server = app.listen(0);
  await once(server, "listening");
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const [id, save] of [[staffId, "staff"], [adminId, "admin"]] as const) {
    const result = await request("/api/auth/login", "", { userId: id, pin });
    assert.equal(result.status, 200);
    if (save === "staff") staffCookie = result.headers.get("set-cookie")!.split(";", 1)[0];
    else adminCookie = result.headers.get("set-cookie")!.split(";", 1)[0];
  }
});

after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  if (courseId) {
    await db.delete(progressTable).where(eq(progressTable.courseId, courseId));
    await db.delete(quizzesTable).where(eq(quizzesTable.courseId, courseId));
    await db.delete(coursesTable).where(eq(coursesTable.id, courseId));
  }
  if (staffId && adminId) await db.delete(usersTable).where(inArray(usersTable.id, [staffId, adminId]));
  await pool.end();
});

test("only admins can record external training; completion does not require an in-app quiz", async () => {
  const body = {
    userId: staffId, courseId,
    completedOn: "2025-03-14T12:00:00.000Z", renewOn: "2027-03-14T12:00:00.000Z",
    evidence: "External provider certificate filed in staff record",
  };
  assert.equal((await request("/api/progress/external-completion", "", body)).status, 401);
  assert.equal((await request("/api/progress/external-completion", staffCookie, body)).status, 403);
  const result = await request("/api/progress/external-completion", adminCookie, body);
  assert.equal(result.status, 200, await result.text().then(text => text));
});

test("record is attributable, editable, and cannot be downgraded by ordinary learner progress", async () => {
  const [record] = await db.select().from(progressTable).where(eq(progressTable.courseId, courseId));
  assert.equal(record.status, "completed");
  assert.equal(record.completionSource, "external");
  assert.equal(record.quizScore, null);
  assert.equal(record.externalRecordedBy, adminId);
  assert.equal(record.externalEvidence, "External provider certificate filed in staff record");
  assert.equal(record.completedAt?.toISOString().slice(0, 10), "2025-03-14");
  const update = await request("/api/progress/external-completion", adminCookie, {
    userId: staffId, courseId, completedOn: "2025-03-14T12:00:00.000Z",
    renewOn: "2027-05-14T12:00:00.000Z", evidence: "Corrected expiry from provider certificate",
  });
  assert.equal(update.status, 200);
  const courseProgress = await request("/api/progress", staffCookie, {
    userId: staffId, courseId, status: "in_progress", progressPercent: 10,
  });
  assert.equal(courseProgress.status, 200);
  const [afterUpdate] = await db.select().from(progressTable).where(eq(progressTable.courseId, courseId));
  assert.equal(afterUpdate.status, "completed");
  assert.equal(afterUpdate.progressPercent, 100);
  assert.equal(afterUpdate.renewalDate?.toISOString().slice(0, 10), "2027-05-14");
  assert.equal(afterUpdate.externalEvidence, "Corrected expiry from provider certificate");
  const learnerResponse = await fetch(`${url}/api/users/${staffId}/progress`, {
    headers: { cookie: staffCookie, "x-forwarded-proto": "https" },
  });
  const [learnerRecord] = await learnerResponse.json() as Array<Record<string, unknown>>;
  assert.equal(learnerRecord.completionSource, "external");
  assert.equal(Object.hasOwn(learnerRecord, "externalEvidence"), false);
  const adminResponse = await fetch(`${url}/api/progress/all`, {
    headers: { cookie: adminCookie, "x-forwarded-proto": "https" },
  });
  const adminRecords = await adminResponse.json() as Array<{ courseId: number; externalEvidence: string }>;
  assert.equal(adminRecords.find(r => r.courseId === courseId)?.externalEvidence, afterUpdate.externalEvidence);
});

test("existing in-app completion is not overwritten", async () => {
  await db.insert(progressTable).values({
    userId: adminId, courseId, status: "completed", progressPercent: 100,
    quizScore: 100, completedAt: new Date("2025-08-01T12:00:00.000Z"),
  });
  const result = await request("/api/progress/external-completion", adminCookie, {
    userId: adminId, courseId,
    completedOn: "2025-03-14T12:00:00.000Z", renewOn: "2027-03-14T12:00:00.000Z",
    evidence: "Should not replace in-app completion",
  });
  assert.equal(result.status, 409);
  const [record] = await db.select().from(progressTable).where(eq(progressTable.userId, adminId));
  assert.equal(record.completionSource, null);
  assert.equal(record.quizScore, 100);
});