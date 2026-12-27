import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import { and, eq, inArray } from "drizzle-orm";
import { db, pool, usersTable, coursesTable, progressTable } from "@workspace/db";
import app from "../src/app";

const suffix = `${process.pid}-${Date.now()}`;
const pin = "791364";
let server: Server;
let url = "";
let adminIds: number[] = [];
let traineeIds: number[] = [];
let courseId = 0;
let adminCookie = "";
let secondAdminCookie = "";
let traineeCookie = "";

async function get(path: string, cookie = "") {
  return fetch(`${url}/api${path}`, { headers: cookie ? { cookie } : {} });
}
async function post(path: string, cookie: string, data?: unknown) {
  return fetch(`${url}/api${path}`, {
    method: "POST",
    headers: { ...(cookie ? { cookie } : {}), "content-type": "application/json", "x-forwarded-proto": "https" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
}

async function login(userId: number) {
  const response = await post("/auth/login", "", { userId, pin });
  return { response, cookie: response.headers.get("set-cookie")!.split(";", 1)[0] };
}

before(async () => {
  const pinHash = await bcrypt.hash(pin, 4);
  const admins = await db.insert(usersTable).values([
    { name: `Archive test admin ${suffix}`, email: `archive-admin-${suffix}@example.test`, role: "admin", pinHash },
    { name: `Archive test second admin ${suffix}`, email: `archive-admin-2-${suffix}@example.test`, role: "admin", pinHash },
  ]).returning();
  adminIds = admins.map(user => user.id);
  const trainees = await db.insert(usersTable).values([
    { name: `Archive test staff ${suffix}`, email: `archive-staff-${suffix}@example.test`, role: "trainee", pinHash },
    { name: `Archive legacy delete ${suffix}`, email: `archive-legacy-${suffix}@example.test`, role: "trainee", pinHash },
  ]).returning();
  traineeIds = trainees.map(user => user.id);
  const [course] = await db.insert(coursesTable).values({
    title: `Archive test course ${suffix}`, category: "Test", status: "published",
  }).returning();
  courseId = course.id;
  await db.insert(progressTable).values(traineeIds.map(userId => ({
    userId, courseId, status: "completed", progressPercent: 100,
  })));
  server = app.listen(0);
  await once(server, "listening");
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  adminCookie = (await login(adminIds[0])).cookie;
  secondAdminCookie = (await login(adminIds[1])).cookie;
  traineeCookie = (await login(traineeIds[0])).cookie;
});

after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  if (courseId) {
    await db.delete(progressTable).where(eq(progressTable.courseId, courseId));
    await db.delete(coursesTable).where(eq(coursesTable.id, courseId));
  }
  const userIds = [...adminIds, ...traineeIds].filter(Boolean);
  if (userIds.length) await db.delete(usersTable).where(inArray(usersTable.id, userIds));
  await pool.end();
});

test("archive hides staff, blocks login, revokes sessions, and retains history; restore reverses it", async () => {
  const staffId = traineeIds[0];
  assert.equal((await post(`/users/${staffId}/archive`, traineeCookie)).status, 403);
  assert.equal((await post(`/users/${staffId}/archive`, adminCookie)).status, 204);

  const activeList = await (await get("/users", adminCookie)).json();
  assert.ok(!activeList.some((user: { id: number }) => user.id === staffId));
  const archivedList = await (await get("/users?includeArchived=true", adminCookie)).json();
  assert.ok(archivedList.some((user: { id: number; archivedAt: string | null }) => user.id === staffId && user.archivedAt));
  assert.equal((await get("/auth/users")).status, 401);
  const loginList = await (await get("/auth/users", adminCookie)).json();
  assert.ok(!loginList.some((user: { id: number }) => user.id === staffId));
  assert.equal((await get("/auth/me", traineeCookie)).status, 200);
  assert.equal(await (await get("/auth/me", traineeCookie)).json(), null);
  assert.equal((await post("/auth/login", "", { userId: staffId, pin })).status, 401);
  assert.equal((await get(`/users/${staffId}`, traineeCookie)).status, 401);

  const [progressBeforeRestore] = await db.select().from(progressTable)
    .where(and(eq(progressTable.userId, staffId), eq(progressTable.courseId, courseId)));
  assert.equal(progressBeforeRestore.status, "completed");
  assert.equal((await post(`/users/${staffId}/restore`, adminCookie)).status, 204);
  const restoredList = await (await get("/users", adminCookie)).json();
  assert.ok(restoredList.some((user: { id: number; archivedAt: string | null }) => user.id === staffId && !user.archivedAt));
  const restoredLogin = await login(staffId);
  assert.equal(restoredLogin.response.status, 200);
  const [progressAfterRestore] = await db.select().from(progressTable)
    .where(and(eq(progressTable.userId, staffId), eq(progressTable.courseId, courseId)));
  assert.equal(progressAfterRestore.status, "completed");
});

test("legacy delete now archives; administrator protections keep the current admin access safe", async () => {
  const legacyId = traineeIds[1];
  assert.equal((await fetch(`${url}/api/users/${legacyId}`, {
    method: "DELETE", headers: { cookie: adminCookie },
  })).status, 204);
  const [legacy] = await db.select().from(usersTable).where(eq(usersTable.id, legacyId));
  assert.ok(legacy.archivedAt);
  const [legacyProgress] = await db.select().from(progressTable).where(eq(progressTable.userId, legacyId));
  assert.equal(legacyProgress.status, "completed");

  assert.equal((await post(`/users/${adminIds[0]}/archive`, adminCookie)).status, 400);
  assert.equal((await post(`/users/${adminIds[1]}/archive`, adminCookie)).status, 204);
  assert.equal(await (await get("/auth/me", secondAdminCookie)).json(), null);
  assert.equal((await get("/users", adminCookie)).status, 200);
});
