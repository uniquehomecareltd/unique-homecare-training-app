import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { db, pool, usersTable } from "@workspace/db";
import app from "../src/app";
import {
  sendAnnouncementEmail,
  sendClientAssignmentEmail,
  sendTrainingExpiryEmail,
  setEmailSenderForTesting,
  type EmailDelivery,
} from "../src/lib/email";

const testRunId = `${process.pid}-${Date.now()}`;
const pin = "602184";
const createdUserIds: number[] = [];
const deliveries: EmailDelivery[] = [];
let server: Server;
let baseUrl: string;
let signedInUserId: number;
let otherUserId: number;
let optedInUserId: number;
let signedInCookie: string;

async function createUser(name: string, emailNotifications: boolean) {
  const [user] = await db
    .insert(usersTable)
    .values({
      name,
      email: `email-preference-${name.toLowerCase()}-${testRunId}@example.test`,
      role: "trainee",
      pinHash: await bcrypt.hash(pin, 4),
      requiresPinChange: false,
      emailNotifications,
    })
    .returning({ id: usersTable.id, email: usersTable.email });

  assert.ok(user, "Expected temporary test user to be created");
  createdUserIds.push(user.id);
  return user;
}

describe("email notification preferences", () => {
  before(async () => {
    setEmailSenderForTesting(async (delivery) => {
      deliveries.push(delivery);
      return {};
    });

    const optedOutUser = await createUser("Opted Out", false);
    signedInUserId = optedOutUser.id;
    const otherUser = await createUser("Other Staff", false);
    otherUserId = otherUser.id;
    const optedInUser = await createUser("Opted In", true);
    optedInUserId = optedInUser.id;

    server = app.listen(0);
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;

    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-proto": "https" },
      body: JSON.stringify({ userId: signedInUserId, pin }),
    });
    assert.equal(loginResponse.status, 200);
    const setCookie = loginResponse.headers.get("set-cookie");
    assert.ok(setCookie, "Expected login to establish a session");
    signedInCookie = setCookie.split(";", 1)[0];
  });

  after(async () => {
    setEmailSenderForTesting(undefined);
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
    if (createdUserIds.length > 0) {
      await db.delete(usersTable).where(inArray(usersTable.id, createdUserIds));
    }
    await pool.end();
  });

  test("does not deliver assignment or announcement emails to opted-out staff", async () => {
    const [optedOutUser] = await db
      .select({ email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.id, signedInUserId));
    assert.ok(optedOutUser);

    await sendClientAssignmentEmail({
      toEmail: optedOutUser.email,
      toName: "Opted Out",
      clientName: "Alex Smith",
      appUrl: "https://training.example.test",
    });
    await sendAnnouncementEmail({
      toEmail: optedOutUser.email,
      toName: "Opted Out",
      title: "Important update",
      message: "Please read this update.",
    });

    assert.deepEqual(deliveries, []);

    const [optedInUser] = await db
      .select({ email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.id, optedInUserId));
    assert.ok(optedInUser);
    await sendAnnouncementEmail({
      toEmail: optedInUser.email,
      toName: "Opted In",
      title: "Delivery control",
      message: "This confirms the fake Resend delivery path is active.",
    });
    assert.equal(deliveries.length, 1);
    assert.equal(deliveries[0]?.to, optedInUser.email);
  });

  test("training expiry emails link to the matching record in both formats", async () => {
    const [optedInUser] = await db
      .select({ email: usersTable.email })
      .from(usersTable)
      .where(eq(usersTable.id, optedInUserId));
    assert.ok(optedInUser);

    const actionUrl = "https://training.example.test/training-matrix?userId=42&courseId=17&evidence=external";
    await sendTrainingExpiryEmail({
      toEmail: optedInUser.email,
      toName: "Opted In",
      title: "Official training renewal due soon",
      message: "Alex Example · Medication: external certificate renewal is due (2026-06-06).",
      actionUrl,
    });

    const delivery = deliveries.at(-1);
    assert.ok(delivery);
    assert.ok(delivery.text.includes(actionUrl));
    assert.ok(delivery.html.includes(`href="${actionUrl.replaceAll("&", "&amp;")}"`));
  });

  test("only updates the signed-in staff member's email preference", async () => {
    const response = await fetch(`${baseUrl}/api/users/me/email-notifications`, {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        cookie: signedInCookie,
      },
      body: JSON.stringify({ emailNotifications: true, userId: otherUserId }),
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { emailNotifications: true });

    const users = await db
      .select({ id: usersTable.id, emailNotifications: usersTable.emailNotifications })
      .from(usersTable)
      .where(inArray(usersTable.id, [signedInUserId, otherUserId]));
    const preferences = new Map(users.map((user) => [user.id, user.emailNotifications]));
    assert.equal(preferences.get(signedInUserId), true);
    assert.equal(preferences.get(otherUserId), false);
  });
});