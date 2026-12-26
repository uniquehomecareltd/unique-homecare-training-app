import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import { db, pool, usersTable, coursesTable, progressTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import app from "../src/app";

const suffix = `${process.pid}-${Date.now()}`;
const pin = "729461";
let server: Server;
let url: string;
let adminId: number;
let staffId: number;
let otherId: number;
let courseId: number;
let adminCookie = "";
let staffCookie = "";

async function request(path: string, cookie = "", method = "GET", body?: unknown, ip = "192.0.2.1") {
  return fetch(`${url}/api${path}`, {
    method,
    headers: { "content-type": "application/json", "x-forwarded-proto": "https", "x-forwarded-for": ip, ...(cookie ? { cookie } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
const login = (userId: number, value = pin, ip?: string) =>
  request("/auth/login", "", "POST", { userId, pin: value }, ip);
const readUser = async (id: number) => (await db.select().from(usersTable).where(eq(usersTable.id, id)))[0];
const statusPath = () => `/users/${staffId}/login-lock`;
const unlockPath = () => `/users/${staffId}/unlock`;

before(async () => {
  const pinHash = await bcrypt.hash(pin, 4);
  const users = await db.insert(usersTable).values([
    { name: "Unlock test admin", email: `unlock-admin-${suffix}@example.test`, role: "admin", pinHash },
    { name: "Unlock test staff", email: `unlock-staff-${suffix}@example.test`, role: "trainee", pinHash, requiresPinChange: false },
    { name: "Unlock test other", email: `unlock-other-${suffix}@example.test`, role: "trainee", pinHash },
  ]).returning({ id: usersTable.id });
  [adminId, staffId, otherId] = users.map(u => u.id);
  const [course] = await db.insert(coursesTable).values({
    title: `Unlock regression ${suffix}`, category: "Test", status: "draft",
  }).returning({ id: coursesTable.id });
  courseId = course.id;
  await db.insert(progressTable).values({ userId: staffId, courseId, status: "in_progress", progressPercent: 40 });
  server = app.listen(0);
  await once(server, "listening");
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const id of [adminId, staffId]) {
    const result = await login(id);
    assert.equal(result.status, 200);
    const cookie = result.headers.get("set-cookie")!.split(";", 1)[0];
    if (id === adminId) adminCookie = cookie;
    else staffCookie = cookie;
  }
});

after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  if (staffId) await db.delete(progressTable).where(eq(progressTable.userId, staffId));
  if (courseId) await db.delete(coursesTable).where(eq(coursesTable.id, courseId));
  if (adminId) await db.delete(usersTable).where(inArray(usersTable.id, [adminId, staffId, otherId]));
  await pool.end();
});

test("lock status and unlock are admin-only; invalid IDs and missing users fail safely", async () => {
  const before = await readUser(staffId);
  for (const [path, method] of [[statusPath(), "GET"], [unlockPath(), "POST"]]) {
    assert.equal((await request(path, "", method)).status, 401);
    assert.equal((await request(path, staffCookie, method)).status, 403);
    for (const id of ["0", "-1", "1.5", "abc", "2147483648"]) {
      assert.equal((await request(path.replace(String(staffId), id), adminCookie, method)).status, 400);
    }
    assert.equal((await request(path.replace(String(staffId), "2147483647"), adminCookie, method)).status, 404);
  }
  assert.deepEqual(await readUser(staffId), before);
});

test("profile authorization and credential filtering remain intact", async () => {
  assert.equal((await request(`/users/${staffId}`)).status, 401);
  assert.equal((await request(`/users/${otherId}`, staffCookie)).status, 403);
  for (const cookie of [adminCookie, staffCookie]) {
    const result = await request(`/users/${staffId}`, cookie);
    assert.equal(result.status, 200);
    const profile = await result.json();
    assert.equal(profile.id, staffId);
    for (const field of ["pin", "pinHash", "loginFailedAttempts", "loginLockedUntil"]) {
      assert.ok(!(field in profile));
    }
  }
});

test("unlock clears an active login lock, preserves the PIN, flag, progress and other users, and is repeatable", async () => {
  for (let i = 0; i < 5; i++) assert.equal((await login(staffId, "wrong")).status, 401);
  assert.equal((await login(staffId)).status, 429);
  const before = await readUser(staffId);
  const other = await readUser(otherId);
  const admin = await readUser(adminId);
  const progress = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  const response = await request(statusPath(), adminCookie);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const status = await response.json();
  assert.deepEqual(Object.keys(status).sort(), ["isLocked", "lockedUntil"]);
  assert.equal(status.isLocked, true);
  assert.equal(status.lockedUntil, before.loginLockedUntil!.toISOString());
  for (let i = 0; i < 2; i++) {
    const unlocked = await request(unlockPath(), adminCookie, "POST");
    assert.equal(unlocked.status, 200);
    assert.deepEqual(await unlocked.json(), { isLocked: false, lockedUntil: null });
  }
  assert.deepEqual(await readUser(staffId), { ...before, loginFailedAttempts: 0, loginLockedUntil: null });
  assert.deepEqual(await readUser(otherId), other);
  assert.deepEqual(await readUser(adminId), admin);
  assert.deepEqual(await db.select().from(progressTable).where(eq(progressTable.userId, staffId)), progress);
  assert.equal((await login(staffId)).status, 200);
  assert.deepEqual(await (await request(statusPath(), adminCookie)).json(), { isLocked: false, lockedUntil: null });
});

test("expired locks show not locked; unlock also clears residual attempts without changing a required PIN change", async () => {
  await db.update(usersTable).set({
    loginFailedAttempts: 3, loginLockedUntil: new Date(Date.now() - 60_000), requiresPinChange: true,
  }).where(eq(usersTable.id, staffId));
  assert.deepEqual(await (await request(statusPath(), adminCookie)).json(), { isLocked: false, lockedUntil: null });
  const before = await readUser(staffId);
  assert.equal((await request(unlockPath(), adminCookie, "POST")).status, 200);
  assert.deepEqual(await readUser(staffId), { ...before, loginFailedAttempts: 0, loginLockedUntil: null });
});

test("unlock does not clear the independent IP login rate limit", async () => {
  const ip = "192.0.2.22";
  for (let i = 0; i < 10; i++) {
    assert.equal((await login(staffId, "wrong", ip)).status, i < 5 ? 401 : 429);
  }
  assert.equal((await request(unlockPath(), adminCookie, "POST")).status, 200);
  const limited = await login(staffId, pin, ip);
  assert.equal(limited.status, 429);
  assert.match((await limited.json()).error, /network/);
  assert.equal((await login(staffId, pin, "192.0.2.23")).status, 200);
});
