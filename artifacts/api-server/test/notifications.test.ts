import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { db, notificationsTable, pool, usersTable } from "@workspace/db";
import app from "../src/app";

const testRunId = `${process.pid}-${Date.now()}`;
const pin = "602184";
let server: Server;
let baseUrl: string;
let ownerId: number;
let otherUserId: number;
let ownerCookie: string;
const createdUserIds: number[] = [];

async function createUser(name: string) {
  const [user] = await db
    .insert(usersTable)
    .values({
      name,
      email: `notification-test-${name.toLowerCase()}-${testRunId}@example.test`,
      role: "trainee",
      pinHash: await bcrypt.hash(pin, 4),
      requiresPinChange: false,
    })
    .returning({ id: usersTable.id });

  assert.ok(user, "Expected temporary test user to be created");
  createdUserIds.push(user.id);
  return user.id;
}

async function createNotification(userId: number, read = false) {
  const [notification] = await db
    .insert(notificationsTable)
    .values({
      userId,
      type: "test",
      title: "Notification ownership test",
      message: "Temporary integration-test notification",
      read,
    })
    .returning();

  assert.ok(notification, "Expected temporary notification to be created");
  return notification;
}

async function request(path: string, init: RequestInit = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      cookie: ownerCookie,
    },
  });
}

describe("notification dismissal ownership", () => {
  before(async () => {
    ownerId = await createUser("Owner");
    otherUserId = await createUser("Other");

    server = app.listen(0);
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;

    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-proto": "https",
      },
      body: JSON.stringify({ userId: ownerId, pin }),
    });
    assert.equal(loginResponse.status, 200);
    const setCookie = loginResponse.headers.get("set-cookie");
    assert.ok(setCookie, "Expected login to establish a session");
    ownerCookie = setCookie.split(";", 1)[0];
  });

  after(async () => {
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

  test("deletes a notification owned by the signed-in staff member", async () => {
    const notification = await createNotification(ownerId);

    const response = await request(`/api/notifications/${notification.id}`, {
      method: "DELETE",
    });

    assert.equal(response.status, 204);
    const remaining = await db
      .select({ id: notificationsTable.id })
      .from(notificationsTable)
      .where(eq(notificationsTable.id, notification.id));
    assert.deepEqual(remaining, []);
  });

  test("returns not found and preserves another staff member's notification", async () => {
    const notification = await createNotification(otherUserId);

    const response = await request(`/api/notifications/${notification.id}`, {
      method: "DELETE",
    });

    assert.equal(response.status, 404);
    const [remaining] = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.id, notification.id));
    assert.equal(remaining?.userId, otherUserId);
    assert.equal(remaining?.read, false);
  });

  test("clears only the signed-in user's read notifications", async () => {
    const ownerRead = await createNotification(ownerId, true);
    const ownerUnread = await createNotification(ownerId, false);
    const otherRead = await createNotification(otherUserId, true);
    const otherUnread = await createNotification(otherUserId, false);

    const response = await request("/api/notifications/read", {
      method: "DELETE",
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true, deletedCount: 1 });

    const remaining = await db
      .select({
        id: notificationsTable.id,
        userId: notificationsTable.userId,
        read: notificationsTable.read,
      })
      .from(notificationsTable)
      .where(
        inArray(notificationsTable.id, [
          ownerRead.id,
          ownerUnread.id,
          otherRead.id,
          otherUnread.id,
        ]),
      );

    assert.deepEqual(
      remaining
        .map((notification) => ({
          id: notification.id,
          userId: notification.userId,
          read: notification.read,
        }))
        .sort((a, b) => a.id - b.id),
      [
        { id: ownerUnread.id, userId: ownerId, read: false },
        { id: otherRead.id, userId: otherUserId, read: true },
        { id: otherUnread.id, userId: otherUserId, read: false },
      ].sort((a, b) => a.id - b.id),
    );
  });
});
