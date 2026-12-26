import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import { db, pool, usersTable, coursesTable, lessonsTable, quizzesTable, progressTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import app from "../src/app";

const suffix = `${process.pid}-${Date.now()}`;
const pin = "721846";
let server: Server;
let baseUrl: string;
let courseId: number;
let lessonId: number;
let progressId: number;
const users: number[] = [];
const cookies: string[] = [];

async function request(path: string, cookie: string, method = "GET", body?: unknown) {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

before(async () => {
  const pinHash = await bcrypt.hash(pin, 4);
  const created = await db.insert(usersTable).values([
    { name: "Audience carer", email: `audience-carer-${suffix}@example.test`, role: "trainee", pinHash, managesCarers: false },
    { name: "Audience manager", email: `audience-manager-${suffix}@example.test`, role: "trainee", pinHash, managesCarers: true },
    { name: "Audience admin", email: `audience-admin-${suffix}@example.test`, role: "admin", pinHash },
  ]).returning({ id: usersTable.id });
  users.push(...created.map(u => u.id));
  const [course] = await db.insert(coursesTable).values({
    title: `Audience test ${suffix}`, category: "Test", status: "published", audience: "managers",
  }).returning({ id: coursesTable.id });
  courseId = course.id;
  const [lesson] = await db.insert(lessonsTable).values({
    courseId, title: "Test lesson", orderIndex: 1, contentType: "text",
    lessonQuestions: [{ question: "Example?", options: ["Yes", "No"], correctIndex: 0, explanation: "Yes" }],
  }).returning({ id: lessonsTable.id });
  lessonId = lesson.id;
  await db.insert(quizzesTable).values({
    courseId, passingScore: 50,
    questions: [{ questionText: "Example?", options: ["Yes", "No"], correctAnswer: 0 }],
  });
  const [progress] = await db.insert(progressTable).values({
    courseId, userId: created[0].id, status: "in_progress", progressPercent: 0,
  }).returning({ id: progressTable.id });
  progressId = progress.id;

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const user of created) {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-proto": "https" },
      body: JSON.stringify({ userId: user.id, pin }),
    });
    assert.equal(response.status, 200);
    cookies.push(response.headers.get("set-cookie")!.split(";", 1)[0]);
  }
});

after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  if (courseId) {
    await db.delete(progressTable).where(eq(progressTable.courseId, courseId));
    await db.delete(quizzesTable).where(eq(quizzesTable.courseId, courseId));
    await db.delete(lessonsTable).where(eq(lessonsTable.courseId, courseId));
    await db.delete(coursesTable).where(eq(coursesTable.id, courseId));
  }
  if (users.length) await db.delete(usersTable).where(inArray(usersTable.id, users));
  await pool.end();
});

test("manager course is absent from carer listing and unavailable at every direct content and submission route", async () => {
  const listing = await request("/api/courses", cookies[0]);
  assert.equal(listing.status, 200);
  assert.equal((await listing.json() as Array<{ id: number }>).some(c => c.id === courseId), false);
  const paths: Array<[string, string, unknown?]> = [
    [`/api/courses/${courseId}`, "GET"],
    [`/api/courses/${courseId}/lessons`, "GET"],
    [`/api/courses/${courseId}/quiz`, "GET"],
    [`/api/lessons/${lessonId}`, "GET"],
    [`/api/lessons/${lessonId}/submit`, "POST", { answers: [0], progressId }],
    [`/api/lessons/${lessonId}/workbook-complete`, "POST", { progressId, workbookRevision: "old" }],
    [`/api/courses/${courseId}/quiz/submit`, "POST", { userId: users[0], answers: [0] }],
  ];
  for (const [path, method, body] of paths) {
    const response = await request(path, cookies[0], method, body);
    assert.equal(response.status, 404, `${method} ${path}`);
  }
});

test("designated manager and admin retain course and lesson access", async () => {
  for (const cookie of cookies.slice(1)) {
    const listing = await request("/api/courses", cookie);
    assert.equal((await listing.json() as Array<{ id: number }>).some(c => c.id === courseId), true);
    for (const path of [`/api/courses/${courseId}`, `/api/courses/${courseId}/lessons`,
      `/api/courses/${courseId}/quiz`, `/api/lessons/${lessonId}`]) {
      assert.equal((await request(path, cookie)).status, 200, path);
    }
  }
  const invalidAssignment = await request("/api/progress", cookies[2], "POST", {
    userId: users[0], courseId, status: "not_started", progressPercent: 0,
  });
  assert.equal(invalidAssignment.status, 403);
});

test("workbook changes require a fresh submission, but guide edits do not", async () => {
  const [managerProgress] = await db.insert(progressTable).values({
    courseId, userId: users[1], status: "in_progress", progressPercent: 0,
  }).returning({ id: progressTable.id });
  await db.update(lessonsTable).set({ workbook: "First workbook" }).where(eq(lessonsTable.id, lessonId));
  const lessonPath = `/api/lessons/${lessonId}`;
  const first = await (await request(lessonPath, cookies[1])).json() as { workbookRevision: string; workbookCompleted: boolean };
  assert.equal(first.workbookCompleted, false);
  const quiz = () => request(`${lessonPath}/submit`, cookies[1], "POST", { progressId: managerProgress.id, answers: [0] });
  assert.equal((await quiz()).status, 403);
  assert.equal((await request(`${lessonPath}/workbook-complete`, cookies[1], "POST", {
    progressId: managerProgress.id, workbookRevision: first.workbookRevision,
  })).status, 204);
  assert.equal((await quiz()).status, 200);
  await db.update(lessonsTable).set({ content: "New guide" }).where(eq(lessonsTable.id, lessonId));
  assert.equal((await (await request(lessonPath, cookies[1])).json() as { workbookCompleted: boolean }).workbookCompleted, true);

  await db.update(lessonsTable).set({ workbook: "Updated workbook" }).where(eq(lessonsTable.id, lessonId));
  const updated = await (await request(lessonPath, cookies[1])).json() as { workbookRevision: string; workbookCompleted: boolean };
  assert.notEqual(updated.workbookRevision, first.workbookRevision);
  assert.equal(updated.workbookCompleted, false);
  assert.equal((await quiz()).status, 403);
  assert.equal((await request(`${lessonPath}/workbook-complete`, cookies[1], "POST", {
    progressId: managerProgress.id, workbookRevision: first.workbookRevision,
  })).status, 409);
  assert.equal((await request(`${lessonPath}/workbook-complete`, cookies[1], "POST", {
    progressId: managerProgress.id, workbookRevision: updated.workbookRevision,
  })).status, 204);
  assert.equal((await quiz()).status, 200);
});

test("removing manager responsibility revokes access without changing title or session", async () => {
  assert.equal((await request(`/api/courses/${courseId}`, cookies[1])).status, 200);
  await db.update(usersTable).set({ managesCarers: false }).where(eq(usersTable.id, users[1]));
  assert.equal((await request(`/api/courses/${courseId}`, cookies[1])).status, 404);
  assert.equal((await request(`/api/courses/${courseId}/quiz`, cookies[1])).status, 404);
});