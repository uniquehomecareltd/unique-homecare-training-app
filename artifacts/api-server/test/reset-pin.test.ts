import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import { db, pool, usersTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import app from "../src/app";

const suffix = `${process.pid}-${Date.now()}`;
const originalPin = "716294";
const temporaryPin = "462851";
let server: Server;
let url: string;
let adminId: number;
let staffId: number;
let adminCookie = "";
let staffCookie = "";

async function post(path: string, cookie: string, body?: unknown) {
  return fetch(`${url}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-proto": "https", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body ?? {}),
  });
}

before(async () => {
  const pinHash = await bcrypt.hash(originalPin, 4);
  const users = await db.insert(usersTable).values([
    { name: "PIN reset test admin", email: `pin-reset-admin-${suffix}@example.test`, role: "admin", pinHash, requiresPinChange: false },
    { name: "PIN reset test staff", email: `pin-reset-staff-${suffix}@example.test`, role: "trainee", pinHash, requiresPinChange: false },
  ]).returning({ id: usersTable.id });
  [adminId, staffId] = users.map(u => u.id);
  server = app.listen(0);
  await once(server, "listening");
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const id of [adminId, staffId]) {
    const result = await post("/api/auth/login", "", { userId: id, pin: originalPin });
    assert.equal(result.status, 200);
    const cookie = result.headers.get("set-cookie")!.split(";", 1)[0];
    if (id === adminId) adminCookie = cookie;
    else staffCookie = cookie;
  }
});

after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  if (adminId && staffId) await db.delete(usersTable).where(inArray(usersTable.id, [adminId, staffId]));
  await pool.end();
});

test("only admins can reset a PIN; invalid input leaves the account unchanged", async () => {
  const path = `/api/users/${staffId}/reset-pin`;
  assert.equal((await post(path, "", { newPin: temporaryPin })).status, 401);
  assert.equal((await post(path, staffCookie, { newPin: temporaryPin })).status, 403);
  for (const value of [undefined, 1234, "12", "    ", "1".repeat(21)]) {
    assert.equal((await post(path, adminCookie, { newPin: value })).status, 400);
  }
  assert.equal((await post("/api/users/1.5/reset-pin", adminCookie, { newPin: temporaryPin })).status, 400);
  assert.equal((await post("/api/users/2147483647/reset-pin", adminCookie, { newPin: temporaryPin })).status, 404);
  const [staff] = await db.select().from(usersTable).where(eq(usersTable.id, staffId));
  assert.ok(await bcrypt.compare(originalPin, staff.pinHash!));
  assert.equal(staff.requiresPinChange, false);
});

test("reset clears the lock and requires the temporary PIN to be replaced", async () => {
  await db.update(usersTable).set({
    loginFailedAttempts: 4, loginLockedUntil: new Date(Date.now() + 15 * 60_000),
  }).where(eq(usersTable.id, staffId));
  assert.equal((await post("/api/auth/login", "", { userId: staffId, pin: originalPin })).status, 429);
  assert.equal((await post(`/api/users/${staffId}/reset-pin`, adminCookie, { newPin: temporaryPin })).status, 204);
  const [resetStaff] = await db.select().from(usersTable).where(eq(usersTable.id, staffId));
  assert.equal(resetStaff.loginFailedAttempts, 0);
  assert.equal(resetStaff.loginLockedUntil, null);
  assert.equal(resetStaff.requiresPinChange, true);
  assert.ok(await bcrypt.compare(temporaryPin, resetStaff.pinHash!));
  assert.ok(!await bcrypt.compare(originalPin, resetStaff.pinHash!));
  assert.equal((await post("/api/auth/login", "", { userId: staffId, pin: originalPin })).status, 401);
  const login = await post("/api/auth/login", "", { userId: staffId, pin: temporaryPin });
  assert.equal(login.status, 200);
  assert.equal((await login.json()).requiresPinChange, true);
  const cookie = login.headers.get("set-cookie")!.split(";", 1)[0];
  assert.equal((await post("/api/auth/change-pin", cookie, { currentPin: temporaryPin, newPin: temporaryPin })).status, 400);
  assert.equal((await post("/api/auth/change-pin", cookie, { currentPin: temporaryPin, newPin: "918273" })).status, 204);
  const [changed] = await db.select().from(usersTable).where(eq(usersTable.id, staffId));
  assert.equal(changed.requiresPinChange, false);
  assert.ok(await bcrypt.compare("918273", changed.pinHash!));
});
