import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import http from "node:http";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import {
  db,
  pool,
  usersTable,
  coursesTable,
  progressTable,
  quizRetakeFlagsTable,
} from "@workspace/db";
import app from "../src/app";
import { ensureQuizCatalogueIntegrity } from "../src/lib/quiz-catalogue-integrity";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
let server: http.Server;
let baseUrl = "";
let staffId = 0;
let adminId = 0;
let progressId = 0;
let course13Id = 0;
let staffCookie = "";
let adminCookie = "";

function extractCookie(response: Response): string {
  const header = response.headers.get("set-cookie");
  assert.ok(header, "Expected session cookie");
  return header.split(";")[0];
}

async function login(userId: number, pin: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-proto": "https" },
    body: JSON.stringify({ userId, pin }),
  });
  assert.equal(res.status, 200);
  return extractCookie(res);
}

before(async () => {
  await ensureQuizCatalogueIntegrity();

  const [course13] = await db
    .select({ id: coursesTable.id })
    .from(coursesTable)
    .where(eq(coursesTable.title, "Safeguarding Adults"));
  assert.ok(course13, "Safeguarding Adults course must exist");
  course13Id = course13.id;

  const pinHash = await bcrypt.hash("4321", 4);
  const [admin] = await db.insert(usersTable).values({
    name: `Retake Admin ${suffix}`,
    email: `retake-admin-${suffix}@example.test`,
    role: "admin",
    pinHash,
  }).returning({ id: usersTable.id });
  adminId = admin.id;

  const [staff] = await db.insert(usersTable).values({
    name: `Retake Staff ${suffix}`,
    email: `retake-staff-${suffix}@example.test`,
    role: "trainee",
    pinHash,
  }).returning({ id: usersTable.id });
  staffId = staff.id;

  const originalCompletedAt = new Date("2026-11-10T10:00:00.000Z");
  const originalRenewalDate = new Date("2027-11-10T10:00:00.000Z");
  const [prog] = await db.insert(progressTable).values({
    userId: staffId,
    courseId: course13Id,
    status: "completed",
    progressPercent: 100,
    quizScore: 80,
    completedAt: originalCompletedAt,
    renewalDate: originalRenewalDate,
  }).returning({ id: progressTable.id });
  progressId = prog.id;

  await db.insert(quizRetakeFlagsTable).values({
    progressId,
    userId: staffId,
    courseId: course13Id,
    reason: "Retake required (quiz corrected): earlier completion used a mismatched Mental Capacity Act / DoLS final quiz instead of Safeguarding Adults.",
    originalQuizScore: 80,
    originalCompletedAt,
    originalRenewalDate,
    originalCompletionSource: null,
  });

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      assert.ok(addr && typeof addr === "object");
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  adminCookie = await login(adminId, "4321");
  staffCookie = await login(staffId, "4321");
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  if (progressId) {
    await db.delete(quizRetakeFlagsTable).where(eq(quizRetakeFlagsTable.progressId, progressId));
    await db.delete(progressTable).where(eq(progressTable.id, progressId));
  }
  if (staffId) await db.delete(usersTable).where(eq(usersTable.id, staffId));
  if (adminId) await db.delete(usersTable).where(eq(usersTable.id, adminId));
  await pool.end();
});

test("flagged completion shows retakeRequired, failing preserves original completion, and passing clears flag while keeping audit snapshot", async () => {
  // 1. Both learner progress and admin progress/all report retakeRequired = true
  const userProgRes = await fetch(`${baseUrl}/api/users/${staffId}/progress`, {
    headers: { Cookie: staffCookie },
  });
  assert.equal(userProgRes.status, 200);
  const userProg = await userProgRes.json() as Array<Record<string, unknown>>;
  const flagged = userProg.find(p => p.courseId === course13Id);
  assert.ok(flagged);
  assert.equal(flagged.retakeRequired, true);
  assert.match(String(flagged.retakeReason), /Retake required \(quiz corrected\)/);

  const allProgRes = await fetch(`${baseUrl}/api/progress/all`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(allProgRes.status, 200);
  const allProg = await allProgRes.json() as Array<Record<string, unknown>>;
  const adminFlagged = allProg.find(p => p.id === progressId);
  assert.ok(adminFlagged);
  assert.equal(adminFlagged.retakeRequired, true);

  // 2. Failing retake preserves historical completion and keeps flag active
  const failRes = await fetch(`${baseUrl}/api/courses/${course13Id}/quiz/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: staffCookie },
    body: JSON.stringify({ userId: staffId, answers: [0, 0, 0, 0, 0, 0] }),
  });
  assert.equal(failRes.status, 200);
  const failJson = await failRes.json() as { passed: boolean; score: number };
  assert.equal(failJson.passed, false);

  const [afterFailProgress] = await db.select().from(progressTable).where(eq(progressTable.id, progressId));
  assert.equal(afterFailProgress.status, "completed");
  assert.equal(afterFailProgress.quizScore, 80);

  // 3. Passing retake clears flag and preserves original snapshot
  const passRes = await fetch(`${baseUrl}/api/courses/${course13Id}/quiz/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: staffCookie },
    body: JSON.stringify({ userId: staffId, answers: [1, 1, 1, 1, 1, 1] }),
  });
  assert.equal(passRes.status, 200);
  const passJson = await passRes.json() as { passed: boolean; score: number };
  assert.equal(passJson.passed, true);
  assert.equal(passJson.score, 100);

  const [afterPassFlag] = await db
    .select()
    .from(quizRetakeFlagsTable)
    .where(and(eq(quizRetakeFlagsTable.progressId, progressId), eq(quizRetakeFlagsTable.courseId, course13Id)));
  assert.ok(afterPassFlag.clearedAt, "retake flag should be marked cleared");
  assert.equal(afterPassFlag.originalQuizScore, 80);
  assert.equal(afterPassFlag.retakeQuizScore, 100);
  assert.equal(afterPassFlag.originalRenewalDate?.toISOString(), "2027-11-10T10:00:00.000Z");

  const [afterPassProgress] = await db.select().from(progressTable).where(eq(progressTable.id, progressId));
  assert.equal(afterPassProgress.renewalDate?.toISOString(), "2027-11-10T10:00:00.000Z", "flagged retake pass must preserve existing renewalDate");

  const afterProgRes = await fetch(`${baseUrl}/api/users/${staffId}/progress`, {
    headers: { Cookie: staffCookie },
  });
  const afterProg = await afterProgRes.json() as Array<Record<string, unknown>>;
  const cleared = afterProg.find(p => p.courseId === course13Id);
  assert.ok(cleared);
  assert.equal(cleared.retakeRequired, false);
  assert.ok(cleared.retakeClearedAt);
  assert.equal(cleared.originalQuizScore, 80);
});
