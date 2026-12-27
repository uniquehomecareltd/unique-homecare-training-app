import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import { db, pool, usersTable, coursesTable, lessonsTable, quizzesTable, progressTable, courseTopicMappingsTable, competencyAssessmentHistoryTable } from "@workspace/db";
import { and, eq, inArray, sql } from "drizzle-orm";
import app from "../src/app";
import { CURRICULUM_DRAFTS, seedCurriculum, seedKey } from "../src/lib/curriculum/seed-curriculum";
import { courseInventory, contentFacts } from "../src/lib/training-coverage";

const suffix = `${process.pid}-${Date.now()}`;
const pin = "627384";
let server: Server;
let url = "";
let adminCookie = "";
let staffCookie = "";
let adminId = 0;
let staffId = 0;
let courseId = 0;
let externalId = 0;
let initialLegacyHash = "";
async function request(path: string, cookie: string, method = "GET", data?: unknown) {
  return fetch(`${url}/api${path}`, { method,
    headers: { cookie, "content-type": "application/json", "x-forwarded-proto": "https" },
    body: data === undefined ? undefined : JSON.stringify(data) });
}
async function legacyHash() {
  const result = await db.execute(sql`SELECT md5(coalesce(string_agg(
    json_build_array(l.id,l.title,l.content,l.workbook,l.lesson_questions)::text,'|' ORDER BY l.id),'')) AS hash
    FROM lessons l JOIN courses c ON c.id=l.course_id WHERE c.seed_key IS NULL OR c.seed_key NOT LIKE 'curriculum:%'`);
  return String(result.rows[0].hash);
}
before(async () => {
  initialLegacyHash = await legacyHash();
  const previousProgress = await db.execute(sql`SELECT md5(coalesce(string_agg(row_to_json(p)::text,'|' ORDER BY id),'')) AS hash FROM progress p`);
  await seedCurriculum();
  const inventory = await courseInventory();
  const libertyCourse = inventory.courses.find(c => c.seedKey === seedKey("liberty"))!;
  const libertyGuide = inventory.lessons.find(l => l.courseId === libertyCourse.id && l.title === "Recognising deprivation of liberty at home");
  assert.match(libertyGuide?.content ?? "", /multifactorial assessment/i, "the unchanged seeded guide should receive the 2026 legal update");
  const libertyMapping = inventory.mappings.find(m => m.courseId === libertyCourse.id && m.topicId === "capacity-liberty")!;
  assert.notEqual(libertyMapping.reviewedHash, contentFacts(inventory, libertyCourse).contentHash, "a content update must not be recorded as a completed review");
  assert.equal(await legacyHash(), initialLegacyHash, "original guides, workbooks and knowledge checks must not be overwritten");
  const afterProgress = await db.execute(sql`SELECT md5(coalesce(string_agg(row_to_json(p)::text,'|' ORDER BY id),'')) AS hash FROM progress p`);
  assert.equal(afterProgress.rows[0].hash, previousProgress.rows[0].hash, "existing staff records must remain unchanged");
  const disposable = { ...CURRICULUM_DRAFTS.find(d => d.key === "coshh")!, key: `test-${suffix}`, title: `Coverage disposable ${suffix}` };
  await seedCurriculum([disposable]);
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.seedKey, seedKey(disposable.key)));
  courseId = course.id;
  const [lesson] = await db.select().from(lessonsTable).where(eq(lessonsTable.courseId, courseId));
  await db.update(lessonsTable).set({ workbook: "" }).where(eq(lessonsTable.id, lesson.id));
  await db.update(coursesTable).set({ title: `${course.title} edited` }).where(eq(coursesTable.id, courseId));
  await db.update(courseTopicMappingsTable).set({ active: false, evidence: "Administrator intentionally removed this mapping." }).where(eq(courseTopicMappingsTable.courseId, courseId));
  await seedCurriculum([disposable]);
  const [preserved] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, lesson.id));
  assert.equal(preserved.workbook, "", "an administrator's empty workbook is intentional");
  const [preservedCourse] = await db.select().from(coursesTable).where(eq(coursesTable.id, courseId));
  assert.match(preservedCourse.title, /edited$/);
  const [preservedMapping] = await db.select().from(courseTopicMappingsTable).where(eq(courseTopicMappingsTable.courseId, courseId));
  assert.equal(preservedMapping.active, false, "startup must not recreate removed mappings");

  const pinHash = await bcrypt.hash(pin, 4);
  const users = await db.insert(usersTable).values([
    { name: "Coverage disposable admin", email: `coverage-admin-${suffix}@example.test`, role: "admin", pinHash },
    { name: "Coverage disposable learner", email: `coverage-learner-${suffix}@example.test`, role: "trainee", pinHash },
  ]).returning();
  [adminId, staffId] = users.map(u => u.id);
  const [external] = await db.insert(coursesTable).values({
    title: `External coverage disposable ${suffix}`, category: "Test", status: "published", deliveryMode: "external",
    externalUrl: "https://www.hee.nhs.uk/", requiresCompetency: false,
  }).returning();
  externalId = external.id;
  await db.insert(quizzesTable).values({ courseId: externalId, passingScore: 80,
    questions: [{ questionText: "This must not certify an external programme", options: ["yes", "no"], correctAnswer: 0 }] });
  server = app.listen(0);
  await once(server, "listening");
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const [id, role] of [[adminId, "admin"], [staffId, "staff"]] as const) {
    const response = await request("/auth/login", "", "POST", { userId: id, pin });
    assert.equal(response.status, 200);
    const cookie = response.headers.get("set-cookie")!.split(";", 1)[0];
    if (role === "admin") adminCookie = cookie; else staffCookie = cookie;
  }
});
after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  const ids = [courseId, externalId].filter(Boolean);
  if (ids.length) {
    await db.delete(competencyAssessmentHistoryTable).where(inArray(competencyAssessmentHistoryTable.courseId, ids));
    await db.delete(progressTable).where(inArray(progressTable.courseId, ids));
    await db.delete(lessonsTable).where(inArray(lessonsTable.courseId, ids));
    await db.delete(quizzesTable).where(inArray(quizzesTable.courseId, ids));
    await db.delete(coursesTable).where(inArray(coursesTable.id, ids));
  }
  if (adminId && staffId) await db.delete(usersTable).where(inArray(usersTable.id, [adminId, staffId]));
  await pool.end();
});
test("all topics are visible but draft course details and admin controls are protected", async () => {
  assert.equal((await request("/training-topics", "")).status, 401);
  const admin = await (await request("/training-topics", adminCookie)).json();
  assert.equal(admin.length, 47);
  assert.ok(admin.every((t: any) => t.mappings.length > 0), "every topic needs real material or an official route");
  const staff = await (await request("/training-topics", staffCookie)).json();
  assert.equal(staff.length, 47);
  assert.ok(staff.every((t: any) => t.mappings.every((m: any) => m.status === "published")));
  assert.equal((await request(`/courses/${courseId}`, staffCookie)).status, 404);
  const adminCourse = await (await request(`/courses/${courseId}`, adminCookie)).json();
  assert.ok(adminCourse.contentHash);
  assert.equal((await request(`/training-topics/coshh/courses/${courseId}`, staffCookie, "PUT", {})).status, 403);
});
test("review requires actual current content; unreviewed or changed drafts cannot publish", async () => {
  const originalLessons = await db.select().from(lessonsTable).where(eq(lessonsTable.courseId, courseId));
  const [lesson] = originalLessons;
  const [originalQuiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.courseId, courseId));
  await db.update(lessonsTable).set({ content: "", lessonQuestions: [] }).where(eq(lessonsTable.courseId, courseId));
  await db.update(quizzesTable).set({ questions: [] }).where(eq(quizzesTable.courseId, courseId));
  let course = await (await request(`/courses/${courseId}`, adminCookie)).json();
  const body = { coverage: "substantive", evidence: "Reviewed the current COSHH guide and knowledge questions against the topic outcomes.", approve: false, expectedContentHash: course.contentHash };
  assert.equal((await request(`/training-topics/coshh/courses/${courseId}`, adminCookie, "PUT", body)).status, 204);
  assert.equal((await request(`/courses/${courseId}`, adminCookie, "PATCH", { status: "published" })).status, 409);
  assert.equal((await request(`/training-topics/coshh/courses/${courseId}`, adminCookie, "PUT", { ...body, approve: true })).status, 400);

  await db.update(quizzesTable).set({ questions: [
    { questionText: "Question one", options: ["A", "B"], correctAnswer: 0 },
    { questionText: "Question two", options: ["A", "B"], correctAnswer: 0 },
    { questionText: "Question three", options: ["A", "B"], correctAnswer: 0 },
  ] }).where(eq(quizzesTable.courseId, courseId));
  course = await (await request(`/courses/${courseId}`, adminCookie)).json();
  assert.equal((await request(`/training-topics/coshh/courses/${courseId}`, adminCookie, "PUT", {
    ...body, approve: true, expectedContentHash: course.contentHash,
  })).status, 204);

  await db.update(lessonsTable).set({ content: "Guide content ".repeat(100), lessonQuestions: [] }).where(eq(lessonsTable.id, lesson.id));
  await db.update(quizzesTable).set({ questions: [] }).where(eq(quizzesTable.courseId, courseId));
  course = await (await request(`/courses/${courseId}`, adminCookie)).json();
  const guideOnlyBody = { ...body, approve: true, expectedContentHash: course.contentHash };
  assert.equal((await request(`/training-topics/coshh/courses/${courseId}`, adminCookie, "PUT", guideOnlyBody)).status, 204);
  assert.equal((await request(`/courses/${courseId}`, adminCookie, "PATCH", { status: "published" })).status, 200);
  assert.equal((await (await request(`/courses/${courseId}`, staffCookie)).json()).contentHash, "");
  await db.update(lessonsTable).set({ content: `${lesson.content}<p>Administrator's later factual clarification.</p>` }).where(eq(lessonsTable.id, lesson.id));
  assert.equal((await request(`/training-topics/coshh/courses/${courseId}`, adminCookie, "PUT", guideOnlyBody)).status, 409);
  const topics = await (await request("/training-topics", adminCookie)).json();
  assert.equal(topics.find((t: any) => t.id === "coshh").mappings.find((m: any) => m.courseId === courseId).reviewStatus, "changed");
  await Promise.all(originalLessons.map(original => db.update(lessonsTable).set({
    content: original.content, lessonQuestions: original.lessonQuestions,
  }).where(eq(lessonsTable.id, original.id))));
  await db.update(quizzesTable).set({ questions: originalQuiz.questions }).where(eq(quizzesTable.courseId, courseId));
});
test("a first-time learner can submit immediately; viewing or a workbook alone cannot falsely pass an assessed lesson", async () => {
  const initial = await (await request(`/users/${staffId}/progress`, staffCookie)).json();
  assert.equal(initial.length, 0);
  const opened = await request("/progress", staffCookie, "POST", { userId: staffId, courseId, progressPercent: 0, status: "in_progress" });
  const record = await opened.json();
  assert.equal(record.progressPercent, 0);
  let lessons = await (await request(`/courses/${courseId}/lessons`, staffCookie)).json();
  assert.ok(lessons.every((l: any) => l.knowledgeCheckCompleted === false));
  const lesson = lessons.find((l: any) => l.workbook);
  assert.ok(lesson.lessonQuestions[0].question);
  assert.equal(lesson.lessonQuestions[0].correctIndex, undefined, "the course-list endpoint must not expose answer keys");
  const detail = await (await request(`/lessons/${lesson.id}`, staffCookie)).json();
  assert.equal((await request(`/lessons/${lesson.id}/workbook-complete`, staffCookie, "POST", {
    progressId: record.id, workbookRevision: detail.workbookRevision,
  })).status, 204);
  lessons = await (await request(`/courses/${courseId}/lessons`, staffCookie)).json();
  assert.equal(lessons.find((l: any) => l.id === lesson.id).knowledgeCheckCompleted, false);
  const [storedLesson] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, lesson.id));
  const answer = (storedLesson.lessonQuestions as { correctIndex: number }[])[0].correctIndex;
  assert.equal((await request(`/lessons/${lesson.id}/submit`, staffCookie, "POST", {
    progressId: record.id, answers: [answer],
  })).status, 200);
  lessons = await (await request(`/courses/${courseId}/lessons`, staffCookie)).json();
  assert.equal(lessons.find((l: any) => l.id === lesson.id).knowledgeCheckCompleted, true);
  assert.equal(lessons.filter((l: any) => l.knowledgeCheckCompleted).length, 1);
  const saved = await (await request(`/users/${staffId}/progress`, staffCookie)).json();
  assert.equal(saved.find((p: any) => p.courseId === courseId).progressPercent, 50);
});
test("Training Matrix data remains admin-only for staff sessions", async () => {
  assert.equal((await request("/users", staffCookie)).status, 403, "staff must not fetch the Training Matrix user list");
  assert.equal((await request("/progress/all", staffCookie)).status, 403, "staff must not fetch all training progress");
  assert.equal((await request("/clients/assignments/all", staffCookie)).status, 403, "staff must not fetch the matrix client assignments");
  assert.equal((await request("/clients", staffCookie)).status, 403, "staff must not fetch the administrator client list");
  assert.equal((await request("/users", adminCookie)).status, 200);
  assert.equal((await request("/progress/all", adminCookie)).status, 200);
  assert.equal((await request("/clients/assignments/all", adminCookie)).status, 200);
  assert.equal((await request("/clients", adminCookie)).status, 200);
});

test("knowledge completion never silently establishes practical competence or reveals private evidence", async () => {
  await db.update(coursesTable).set({ deliveryMode: "blended", requiresCompetency: true }).where(eq(coursesTable.id, courseId));
  await db.update(progressTable).set({ status: "completed", progressPercent: 100, quizScore: 91, completedAt: new Date("2026-10-01T12:00:00Z") }).where(and(
    eq(progressTable.userId, staffId), eq(progressTable.courseId, courseId)));
  const [beforeAssessment] = await db.select().from(progressTable).where(and(
    eq(progressTable.userId, staffId), eq(progressTable.courseId, courseId)));
  const before = {
    status: beforeAssessment.status,
    progressPercent: beforeAssessment.progressPercent,
    quizScore: beforeAssessment.quizScore,
    completedAt: beforeAssessment.completedAt?.toISOString(),
  };
  let progress = await (await request(`/users/${staffId}/progress`, staffCookie)).json();
  assert.equal(progress.find((p: any) => p.courseId === courseId).requirementsMet, false);
  const evidence = {
    userId: staffId, courseId, revoke: false,
    confirmedAt: "2026-10-02T12:00:00.000Z",
    expiresAt: new Date(Date.now() + 30 * 86400_000).toISOString(),
    evidence: "Observed safe use of the approved task controls; assessor confirmed the relevant skills.",
  };
  assert.equal((await request("/progress/competency", staffCookie, "POST", evidence)).status, 403);
  assert.equal((await request("/progress/all", staffCookie)).status, 403);
  assert.equal((await request("/progress/competency", adminCookie, "POST", { ...evidence, confirmedAt: "2099-01-01T00:00:00Z" })).status, 400);
  const legacyEvidence = "Earlier signed practical assessment stored in the staff file.";
  await db.update(progressTable).set({
    competencyConfirmedAt: new Date(Date.now() - 14 * 86400_000),
    competencyExpiresAt: new Date(Date.now() + 30 * 86400_000),
    competencyEvidence: legacyEvidence,
    competencyRecordedBy: adminId,
  }).where(and(eq(progressTable.userId, staffId), eq(progressTable.courseId, courseId)));
  assert.equal((await request("/progress/competency", adminCookie, "POST", evidence)).status, 204);
  progress = await (await request(`/users/${staffId}/progress`, staffCookie)).json();
  const mine = progress.find((p: any) => p.courseId === courseId);
  assert.equal(mine.requirementsMet, true);
  assert.equal(mine.competencyEvidence, undefined);
  assert.equal(mine.competencyRecordedBy, undefined);
  assert.equal(mine.competencyHistory, undefined);
  const write = await (await request("/progress", staffCookie, "POST", { userId: staffId, courseId, progressPercent: 100 })).json();
  assert.equal(write.competencyEvidence, undefined);
  assert.equal(write.competencyHistory, undefined);
  const adminProgress = await (await request(`/users/${staffId}/progress`, adminCookie)).json();
  assert.equal(adminProgress.find((p: any) => p.courseId === courseId).competencyEvidence, evidence.evidence);
  const secondEvidence = {
    ...evidence,
    confirmedAt: new Date(Date.now() - 7 * 86400_000).toISOString(),
    expiresAt: new Date(Date.now() - 86400_000).toISOString(),
    evidence: "Second observation confirmed the same safe practice using the current approved task controls.",
  };
  assert.equal((await request("/progress/competency", adminCookie, "POST", secondEvidence)).status, 204);
  progress = await (await request(`/users/${staffId}/progress`, staffCookie)).json();
  assert.equal(progress.find((p: any) => p.courseId === courseId).requirementsMet, false, "expired practical evidence must not satisfy the requirement");
  assert.equal((await request("/progress/competency", adminCookie, "POST", { userId: staffId, courseId, revoke: true })).status, 400);
  const withdrawalReason = "The assessor identified that the recorded procedure is no longer being followed consistently.";
  assert.equal((await request("/progress/competency", adminCookie, "POST", {
    userId: staffId, courseId, revoke: true, withdrawalReason,
  })).status, 204);
  progress = await (await request(`/users/${staffId}/progress`, staffCookie)).json();
  const withdrawnLearnerRecord = progress.find((p: any) => p.courseId === courseId);
  assert.equal(withdrawnLearnerRecord.status, "completed");
  assert.equal(withdrawnLearnerRecord.requirementsMet, false);
  assert.equal(withdrawnLearnerRecord.competencyEvidence, undefined);

  const finalEvidence = {
    ...evidence,
    confirmedAt: new Date(Date.now() - 5_000).toISOString(),
    expiresAt: new Date(Date.now() + 30 * 86400_000).toISOString(),
    evidence: "Follow-up observation confirmed safe practice after coaching and assessor review.",
  };
  assert.equal((await request("/progress/competency", adminCookie, "POST", finalEvidence)).status, 204);
  const adminHistoryResponse = await request(`/users/${staffId}/progress`, adminCookie);
  const adminRecord = (await adminHistoryResponse.json()).find((p: any) => p.courseId === courseId);
  assert.equal(adminRecord.competencyHistory.length, 5);
  assert.deepEqual(adminRecord.competencyHistory.map((entry: any) => entry.action), ["assessment", "reassessment", "reassessment", "revocation", "reassessment"]);
  assert.equal(adminRecord.competencyHistory[0].evidence, legacyEvidence);
  assert.equal(adminRecord.competencyHistory[0].recordedBy, adminId);
  assert.equal(adminRecord.competencyHistory[0].recordedAt, null, "the legacy recording timestamp must not be invented");
  assert.equal(adminRecord.competencyHistory[1].evidence, evidence.evidence);
  assert.equal(adminRecord.competencyHistory[2].evidence, secondEvidence.evidence);
  assert.equal(adminRecord.competencyHistory[3].withdrawalReason, withdrawalReason);
  assert.equal(adminRecord.competencyHistory[4].recordedBy, adminId);
  assert.ok(adminRecord.competencyHistory.slice(1).every((entry: any) => entry.recordedAt));
  assert.equal(adminRecord.competencyEvidence, finalEvidence.evidence);
  assert.equal(adminRecord.requirementsMet, true);

  const allProgress = await (await request("/progress/all", adminCookie)).json();
  const matrixRecord = allProgress.find((p: any) => p.userId === staffId && p.courseId === courseId);
  assert.equal(matrixRecord.competencyHistory.length, 5);
  assert.equal((await request("/progress/competency", adminCookie, "POST", {
    userId: staffId,
    courseId,
    revoke: true,
    withdrawalReason: "The latest assessment record is withdrawn after this verification check.",
  })).status, 204);
  const afterWithdrawal = await (await request(`/users/${staffId}/progress`, staffCookie)).json();
  assert.equal(afterWithdrawal.find((p: any) => p.courseId === courseId).requirementsMet, false);
  const [afterAssessment] = await db.select().from(progressTable).where(and(
    eq(progressTable.userId, staffId), eq(progressTable.courseId, courseId)));
  assert.deepEqual({
    status: afterAssessment.status,
    progressPercent: afterAssessment.progressPercent,
    quizScore: afterAssessment.quizScore,
    completedAt: afterAssessment.completedAt?.toISOString(),
  }, before, "competency changes must not alter online learner progress");
});
test("external routes reject local quiz/completion and accept explicit no-expiry official evidence", async () => {
  assert.equal((await request(`/courses/${externalId}/quiz`, staffCookie)).status, 404);
  assert.equal((await request(`/courses/${externalId}/quiz`, adminCookie, "POST", {
    passingScore: 80, questions: [{ questionText: "Not an official assessment", options: ["A", "B"], correctAnswer: 0 }],
  })).status, 400);
  const response = await request("/progress", staffCookie, "POST", { userId: staffId, courseId: externalId, progressPercent: 0 });
  const progress = await response.json();
  assert.equal((await request(`/progress/${progress.id}/complete`, staffCookie, "POST", {})).status, 403);
  const quizResult = await request(`/courses/${externalId}/quiz/submit`, staffCookie, "POST", { userId: staffId, answers: [0] });
  assert.equal(quizResult.status, 403);
  const record = await request("/progress/external-completion", adminCookie, "POST",
    { userId: staffId, courseId: externalId, completedOn: "2026-11-01", renewOn: null, evidence: "Official stage certificate verified against approved provider and required delivery." });
  assert.equal(record.status, 200, await record.clone().text());
  const saved = await record.json();
  assert.equal(saved.requirementsMet, true);
  assert.equal(saved.completionSource, "external");
  assert.equal(saved.renewalDate, null);
});
test("a new draft's actual workbook and lesson check work, while a final pass remains knowledge-only without practice evidence", async () => {
  const lessons = await db.select().from(lessonsTable).where(eq(lessonsTable.courseId, courseId));
  const lesson = lessons.find(l => l.workbook)!;
  const publicLesson = await (await request(`/lessons/${lesson.id}`, staffCookie)).json();
  assert.match(publicLesson.content, /^## /);
  assert.ok(publicLesson.lessonQuestions[0].question);
  assert.equal(publicLesson.lessonQuestions[0].correctIndex, undefined);
  assert.equal(publicLesson.lessonQuestions[0].correctAnswer, undefined);
  const [progress] = await db.select().from(progressTable).where(and(eq(progressTable.userId, staffId), eq(progressTable.courseId, courseId)));
  assert.equal((await request(`/lessons/${lesson.id}/workbook-complete`, staffCookie, "POST", {
    progressId: progress.id, workbookRevision: publicLesson.workbookRevision,
  })).status, 204);
  const questions = lesson.lessonQuestions as { correctIndex: number }[];
  const check = await request(`/lessons/${lesson.id}/submit`, staffCookie, "POST", {
    progressId: progress.id, answers: questions.map(q => q.correctIndex),
  });
  assert.equal(check.status, 200);
  assert.equal((await check.json()).allCorrect, true);
  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.courseId, courseId));
  const result = await request(`/courses/${courseId}/quiz/submit`, staffCookie, "POST", {
    userId: staffId, answers: (quiz.questions as { correctAnswer: number }[]).map(q => q.correctAnswer),
  });
  assert.equal(result.status, 200);
  assert.equal((await result.json()).passed, true);
  const records = await (await request(`/users/${staffId}/progress`, staffCookie)).json();
  const saved = records.find((p: any) => p.courseId === courseId);
  assert.equal(saved.status, "completed");
  assert.equal(saved.requirementsMet, false);
  assert.equal(saved.requirementStatus, "evidence_required");
  assert.equal(saved.renewalDate, null);
});
