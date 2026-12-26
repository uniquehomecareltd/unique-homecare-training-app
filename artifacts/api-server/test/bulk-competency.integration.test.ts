import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import {
  db, pool, usersTable, coursesTable, progressTable, competencyAssessmentHistoryTable,
} from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import app from "../src/app";

const suffix = `${process.pid}-${Date.now()}`;
const pin = "368247";
let server: Server;
let url = "";
let adminId = 0;
let staffIds: number[] = [];
let adminCookie = "";
let staffCookie = "";
let courseIds: number[] = [];

async function request(path: string, cookie: string, data?: unknown) {
  return fetch(`${url}/api${path}`, {
    method: "POST",
    headers: { ...(cookie ? { cookie } : {}), "content-type": "application/json", "x-forwarded-proto": "https" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
}
const payload = (userIds: number[], overrides = {}) => ({
  courseId: courseIds[0], userIds, confirmedAt: "2026-11-01", expiresAt: null,
  evidence: "Observed the individual complete the assessed practical skill safely.", confirmed: true, ...overrides,
});

before(async () => {
  const pinHash = await bcrypt.hash(pin, 4);
  const users = await db.insert(usersTable).values([
    { name: `Bulk competency admin ${suffix}`, email: `bulk-comp-admin-${suffix}@example.test`, role: "admin", pinHash },
    { name: `Bulk competency staff one ${suffix}`, email: `bulk-comp-one-${suffix}@example.test`, role: "trainee", pinHash },
    { name: `Bulk competency staff two ${suffix}`, email: `bulk-comp-two-${suffix}@example.test`, role: "trainee", pinHash },
    { name: `Bulk competency staff three ${suffix}`, email: `bulk-comp-three-${suffix}@example.test`, role: "trainee", pinHash },
    { name: `Bulk competency incomplete ${suffix}`, email: `bulk-comp-incomplete-${suffix}@example.test`, role: "trainee", pinHash },
    { name: `Bulk competency prior completion ${suffix}`, email: `bulk-comp-prior-${suffix}@example.test`, role: "trainee", pinHash },
  ]).returning();
  adminId = users[0].id;
  staffIds = users.slice(1).map(user => user.id);
  const courses = await db.insert(coursesTable).values([
    { title: `Bulk competency skill ${suffix}`, category: "Test", status: "published", requiresCompetency: true },
    { title: `Bulk competency ordinary ${suffix}`, category: "Test", status: "published" },
    { title: `Bulk competency external ${suffix}`, category: "Test", status: "published", deliveryMode: "external" },
    { title: `Bulk competency draft ${suffix}`, category: "Test", status: "draft", requiresCompetency: true },
  ]).returning();
  courseIds = courses.map(course => course.id);
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await db.insert(progressTable).values([
    { userId: staffIds[0], courseId: courseIds[0], status: "completed", progressPercent: 100, quizScore: 84 },
    { userId: staffIds[1], courseId: courseIds[0], status: "completed", progressPercent: 100, quizScore: 96,
      competencyConfirmedAt: new Date("2026-08-01"), competencyEvidence: "Previously observed.", competencyRecordedBy: adminId },
    { userId: staffIds[2], courseId: courseIds[0], status: "completed", progressPercent: 100, quizScore: 75,
      competencyConfirmedAt: new Date("2025-08-01"), competencyExpiresAt: yesterday,
      competencyEvidence: "Expired assessment.", competencyRecordedBy: adminId },
    { userId: staffIds[3], courseId: courseIds[0], status: "in_progress", progressPercent: 40, quizScore: 20 },
    { userId: staffIds[4], courseId: courseIds[0], status: "completed", progressPercent: 100, completionSource: "external", quizScore: null },
    { userId: staffIds[0], courseId: courseIds[1], status: "completed", progressPercent: 100 },
    { userId: staffIds[0], courseId: courseIds[2], status: "completed", progressPercent: 100, completionSource: "external" },
  ]);
  const [expiredProgress] = await db.select().from(progressTable)
    .where(eq(progressTable.userId, staffIds[2]));
  await db.insert(competencyAssessmentHistoryTable).values({
    progressId: expiredProgress.id, userId: staffIds[2], courseId: courseIds[0], action: "assessment",
    assessedAt: new Date("2025-08-01"), reviewDate: yesterday,
    evidence: "Expired assessment.", recordedBy: adminId,
  });
  server = app.listen(0);
  await once(server, "listening");
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const [id, role] of [[adminId, "admin"], [staffIds[0], "staff"]] as const) {
    const response = await request("/auth/login", "", { userId: id, pin });
    assert.equal(response.status, 200);
    const cookie = response.headers.get("set-cookie")!.split(";", 1)[0];
    if (role === "admin") adminCookie = cookie; else staffCookie = cookie;
  }
});

after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  if (courseIds.length) {
    await db.delete(competencyAssessmentHistoryTable).where(inArray(competencyAssessmentHistoryTable.courseId, courseIds));
    await db.delete(progressTable).where(inArray(progressTable.courseId, courseIds));
    await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
  }
  const userIds = [adminId, ...staffIds].filter(Boolean);
  if (userIds.length) await db.delete(usersTable).where(inArray(usersTable.id, userIds));
  await pool.end();
});

test("bulk sign-off is limited to authenticated administrators", async () => {
  assert.equal((await request("/progress/competency/bulk", "", payload([staffIds[0]]))).status, 401);
  assert.equal((await request("/progress/competency/bulk", staffCookie, payload([staffIds[0]]))).status, 403);
});

test("date, evidence, confirmation, competency course and selection are validated atomically", async () => {
  const cases = [
    payload([staffIds[0]], { confirmed: false }),
    payload([staffIds[0]], { confirmedAt: "2026-02-30" }),
    payload([staffIds[0]], { confirmedAt: "2027-01-01" }),
    payload([staffIds[0]], { expiresAt: "2026-10-31" }),
    payload([staffIds[0]], { evidence: "too short" }),
    payload([], {}),
    payload([staffIds[0], staffIds[0]]),
    payload([staffIds[0], staffIds[3]]),
    payload([staffIds[0]], { courseId: courseIds[1] }),
    payload([staffIds[0]], { courseId: courseIds[2] }),
    payload([staffIds[0]], { courseId: courseIds[3] }),
  ];
  for (const body of cases) {
    const response = await request("/progress/competency/bulk", adminCookie, body);
    assert.ok(response.status === 400 || response.status === 409);
  }
  const records = await db.select().from(progressTable).where(inArray(progressTable.userId, staffIds));
  assert.equal(records.find(record => record.userId === staffIds[0] && record.courseId === courseIds[0])?.competencyConfirmedAt, null);
  assert.equal(records.find(record => record.userId === staffIds[2] && record.courseId === courseIds[0])?.competencyEvidence, "Expired assessment.");
});

test("selected assessed staff receive separate audit entries and active existing sign-offs are preserved", async () => {
  const response = await request("/progress/competency/bulk", adminCookie, payload([...staffIds.slice(0, 3), staffIds[4]]));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { recorded: 3, preserved: 1 });
  const records = await db.select().from(progressTable).where(inArray(progressTable.userId, staffIds));
  const newAssessment = records.find(record => record.userId === staffIds[0] && record.courseId === courseIds[0])!;
  const renewedAssessment = records.find(record => record.userId === staffIds[2] && record.courseId === courseIds[0])!;
  const preservedAssessment = records.find(record => record.userId === staffIds[1] && record.courseId === courseIds[0])!;
  const externallyRecognisedKnowledge = records.find(record => record.userId === staffIds[4] && record.courseId === courseIds[0])!;
  assert.equal(newAssessment.competencyConfirmedAt?.toISOString(), "2026-11-01T00:00:00.000Z");
  assert.equal(newAssessment.competencyRecordedBy, adminId);
  assert.equal(newAssessment.quizScore, 84);
  assert.equal(renewedAssessment.competencyEvidence, "Observed the individual complete the assessed practical skill safely.");
  assert.equal(renewedAssessment.quizScore, 75);
  assert.equal(preservedAssessment.competencyEvidence, "Previously observed.");
  assert.equal(preservedAssessment.quizScore, 96);
  assert.equal(externallyRecognisedKnowledge.completionSource, "external", "practical assessment does not alter how prior knowledge completion was recorded");
  assert.equal(externallyRecognisedKnowledge.competencyRecordedBy, adminId);
  const history = await db.select().from(competencyAssessmentHistoryTable)
    .where(inArray(competencyAssessmentHistoryTable.progressId, [newAssessment.id, renewedAssessment.id, preservedAssessment.id]));
  assert.equal(history.filter(entry => entry.progressId === newAssessment.id).length, 1);
  assert.deepEqual(history.filter(entry => entry.progressId === renewedAssessment.id).map(entry => entry.action), ["assessment", "reassessment"]);
  assert.equal(history.filter(entry => entry.progressId === preservedAssessment.id).length, 0);
  const retry = await request("/progress/competency/bulk", adminCookie, payload([...staffIds.slice(0, 3), staffIds[4]], { confirmedAt: "2026-10-01" }));
  assert.equal(retry.status, 200);
  assert.deepEqual(await retry.json(), { recorded: 0, preserved: 4 });
});
