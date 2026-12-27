import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import http from "node:http";
import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import {
  db,
  pool,
  usersTable,
  coursesTable,
  progressTable,
  quizRetakeFlagsTable,
  certificateIssueLogsTable,
  externalCertificateFilesTable,
} from "@workspace/db";
import app from "../src/app";
import { ensureGovernanceSchema } from "../src/lib/governance-schema";
import { findOutdatedQuizTermIssues } from "../src/routes/governance";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
let server: http.Server;
let baseUrl = "";
let adminId = 0;
let carerId = 0;
let progressId = 0;
let courseId = 0;
let adminCookie = "";
let carerCookie = "";
let createdCertLogId = 0;
let createdExtFileId = 0;
const createdFlagIds: number[] = [];
const createdExtraProgressIds: number[] = [];
const adminName = `Governance Admin ${suffix}`;
const carerName = `Governance Carer ${suffix}`;

function extractCookie(res: Response): string {
  const header = res.headers.get("set-cookie");
  assert.ok(header, "Expected set-cookie header");
  return header.split(";")[0];
}

async function postJson(path: string, body: unknown, cookie = "") {
  return fetch(`${baseUrl}/api${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-proto": "https",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

async function getReq(path: string, cookie = "") {
  return fetch(`${baseUrl}/api${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

before(async () => {
  await ensureGovernanceSchema();

  const [course] = await db
    .select({ id: coursesTable.id })
    .from(coursesTable)
    .where(eq(coursesTable.title, "Safeguarding Adults"));
  assert.ok(course, "Safeguarding Adults course must exist");
  courseId = course.id;

  const pinHash = await bcrypt.hash("2468", 4);
  const [admin] = await db
    .insert(usersTable)
    .values({
      name: adminName,
      email: `gov-admin-${suffix}@example.test`,
      role: "admin",
      pinHash,
    })
    .returning({ id: usersTable.id });
  adminId = admin.id;

  const [carer] = await db
    .insert(usersTable)
    .values({
      name: carerName,
      email: `gov-carer-${suffix}@example.test`,
      role: "trainee",
      jobTitle: "Care Worker",
      pinHash,
    })
    .returning({ id: usersTable.id });
  carerId = carer.id;

  // Progress record expiring in 10 days
  const in10Days = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
  const [prog] = await db
    .insert(progressTable)
    .values({
      userId: carerId,
      courseId,
      status: "completed",
      progressPercent: 100,
      quizScore: 90,
      completedAt: new Date("2026-01-15T10:00:00.000Z"),
      renewalDate: in10Days,
    })
    .returning({ id: progressTable.id });
  progressId = prog.id;

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      assert.ok(addr && typeof addr === "object");
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  // Login by full name (case & whitespace insensitive)
  const adminLogin = await postJson("/auth/login", { name: `  ${adminName.toUpperCase()}  `, pin: "2468" });
  assert.equal(adminLogin.status, 200);
  adminCookie = extractCookie(adminLogin);

  const carerLogin = await postJson("/auth/login", { name: carerName.toLowerCase(), pin: "2468" });
  assert.equal(carerLogin.status, 200);
  carerCookie = extractCookie(carerLogin);
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  if (createdFlagIds.length > 0) {
    await db.delete(quizRetakeFlagsTable).where(inArray(quizRetakeFlagsTable.id, createdFlagIds));
  }
  if (createdExtraProgressIds.length > 0) {
    await db.delete(progressTable).where(inArray(progressTable.id, createdExtraProgressIds));
  }
  if (createdCertLogId) {
    await db.delete(certificateIssueLogsTable).where(eq(certificateIssueLogsTable.id, createdCertLogId));
  }
  if (createdExtFileId) {
    await db.delete(externalCertificateFilesTable).where(eq(externalCertificateFilesTable.id, createdExtFileId));
  }
  if (progressId) {
    await db.delete(progressTable).where(eq(progressTable.id, progressId));
  }
  if (carerId) await db.delete(usersTable).where(eq(usersTable.id, carerId));
  if (adminId) await db.delete(usersTable).where(eq(usersTable.id, adminId));
  await pool.end();
});

test("unauthenticated users cannot list /api/auth/users and bad name/PIN returns generic error", async () => {
  const unauthUsers = await getReq("/auth/users");
  assert.equal(unauthUsers.status, 401);

  const carerUsers = await getReq("/auth/users", carerCookie);
  assert.equal(carerUsers.status, 403);

  const badLogin = await postJson("/auth/login", { name: "Nonexistent Person", pin: "2468" });
  assert.equal(badLogin.status, 401);
  const badBody = await badLogin.json() as { error: string };
  assert.equal(badBody.error, "Name or PIN not recognised");
});

test("all governance manager endpoints enforce admin-only server-side authorisation", async () => {
  const adminEndpoints = [
    "/governance/training-matrix/export.csv",
    "/governance/training-matrix/export-data",
    "/governance/expiring-training",
    "/governance/care-certificate",
    "/governance/certificates/log",
    "/governance/external-certificates",
    "/governance/quiz-integrity-check",
    "/governance/retake-flags",
  ];

  for (const ep of adminEndpoints) {
    assert.equal((await getReq(ep)).status, 401, `${ep} must reject unauthenticated`);
    assert.equal((await getReq(ep, carerCookie)).status, 403, `${ep} must reject non-admin`);
    assert.equal((await getReq(ep, adminCookie)).status, 200, `${ep} must allow admin`);
  }
});

test("matrix CSV export, expiring training panel, Care Certificate 1-16, certificate log, and quiz integrity check work accurately", async () => {
  // 1. Matrix CSV
  const csvRes = await getReq("/governance/training-matrix/export.csv", adminCookie);
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.match(csvText, /Staff Name,Role,Course Title,Status,Knowledge Completion Date/);
  assert.match(csvText, new RegExp(carerName));
  assert.match(csvText, /15\/01\/2026/);

  // 2. Expiring training panel lists our 10-day expiring record
  const expRes = await getReq("/governance/expiring-training", adminCookie);
  const expData = await expRes.json() as { items: Array<{ staffId: number; urgency: string }> };
  const match = expData.items.find((i) => i.staffId === carerId);
  assert.ok(match, "Expected carer's 10-day expiring item to appear");
  assert.equal(match.urgency, "expiring_soon");

  // 3. Care Certificate 1-16 returns exactly 16 standards and marks draft/missing honestly
  const ccRes = await getReq("/governance/care-certificate", adminCookie);
  const ccData = await ccRes.json() as { standards: Array<{ standardNumber: number; courseStatus: string }>; totalStandardsCount: number };
  assert.equal(ccData.totalStandardsCount, 16);
  assert.equal(ccData.standards.length, 16);
  const std16 = ccData.standards.find((s) => s.standardNumber === 16);
  assert.ok(std16 && (std16.courseStatus === "draft" || std16.courseStatus === "published"));

  // 4. Certificate audit log records download & appears for admin
  const logRes = await postJson(
    "/governance/certificates/log",
    { staffUserId: carerId, courseId, quizScore: 90, completedAt: "2026-01-15T10:00:00.000Z" },
    carerCookie,
  );
  assert.equal(logRes.status, 201);
  const logEntry = await logRes.json() as { id: number };
  createdCertLogId = logEntry.id;

  // Non-admin cannot log for someone else
  const forbiddenLog = await postJson(
    "/governance/certificates/log",
    { staffUserId: adminId, courseId },
    carerCookie,
  );
  assert.equal(forbiddenLog.status, 403);

  // External certificate upload rejects disallowed MIME types and oversized files
  const badMime = await postJson(
    "/governance/external-certificates/upload-url",
    { fileName: "script.exe", contentType: "application/x-msdownload", sizeBytes: 1024 },
    adminCookie,
  );
  assert.equal(badMime.status, 400);

  // Metadata save works for valid private /objects/ path
  const extSave = await postJson(
    "/governance/external-certificates",
    {
      progressId,
      fileName: "oliver-mcgowan-tier1.pdf",
      contentType: "application/pdf",
      sizeBytes: 20480,
      objectPath: `/objects/uploads/test-${suffix}`,
    },
    adminCookie,
  );
  assert.equal(extSave.status, 201);
  const extRow = await extSave.json() as { id: number };
  createdExtFileId = extRow.id;

  // Non-admin cannot download external certificate
  const carerDl = await getReq(`/governance/external-certificates/${createdExtFileId}/download`, carerCookie);
  assert.equal(carerDl.status, 403);

  // 5. Quiz integrity check is read-only and returns scan summary
  const qiRes = await getReq("/governance/quiz-integrity-check", adminCookie);
  const qiData = await qiRes.json() as {
    totalCoursesScanned: number;
    findings: Array<{ courseId: number; courseTitle: string; courseStatus: string; issues: Array<{ code: string }> }>;
  };
  assert.ok(qiData.totalCoursesScanned > 0);
  // Courses 13, 31, 37 and clinical CSCI course 56 (Syringe Driver Awareness) must have ZERO findings
  for (const safeCourseId of [13, 31, 37, 56]) {
    assert.equal(
      qiData.findings.some((f) => f.courseId === safeCourseId),
      false,
      `Course ${safeCourseId} should have no quiz integrity issues`,
    );
  }
});

test("outdated quiz term check ignores clinical CSCI (Continuous Subcutaneous Infusion) while still flagging regulator references", () => {
  const clinicalSyringeQuiz = [
    {
      questionText: "What does CSCI stand for?",
      options: [
        "Controlled Subcutaneous Care Infusion",
        "Continuous Subcutaneous Infusion",
        "Continuous Subdermal Chemical Injection",
        "Care Support and Clinical Infusion",
      ],
      correctAnswer: 1,
    },
  ];
  assert.deepEqual(findOutdatedQuizTermIssues(clinicalSyringeQuiz), []);

  const literalRegulatorQuiz = [
    {
      questionText: "Which body inspects homecare services?",
      options: ["Commission for Social Care Inspection", "Care Quality Commission"],
      correctAnswer: 1,
    },
  ];
  const literalIssues = findOutdatedQuizTermIssues(literalRegulatorQuiz);
  assert.equal(literalIssues.length, 1);
  assert.equal(literalIssues[0].code, "outdated_term");
  assert.match(literalIssues[0].message, /Commission for Social Care Inspection/);

  const bareAbbreviationQuiz = [
    {
      questionText: "Who replaced the CSCI in 2009?",
      options: ["CQC", "Ofsted"],
      correctAnswer: 0,
    },
  ];
  const bareIssues = findOutdatedQuizTermIssues(bareAbbreviationQuiz);
  assert.equal(bareIssues.length, 1);
  assert.equal(bareIssues[0].code, "outdated_term");
  assert.match(bareIssues[0].message, /Commission for Social Care Inspection/);
});

test("manager-only retake sign-off clears flags individually and in bulk without altering progress or fabricating quiz attempts", async () => {
  // Non-admin and unauthenticated callers cannot invoke sign-off endpoints
  assert.equal((await postJson("/governance/retake-flags/sign-off-safeguarding", {})).status, 401);
  assert.equal((await postJson("/governance/retake-flags/sign-off-safeguarding", {}, carerCookie)).status, 403);
  assert.equal((await postJson("/governance/retake-flags/999999/sign-off", {})).status, 401);
  assert.equal((await postJson("/governance/retake-flags/999999/sign-off", {}, carerCookie)).status, 403);

  // Create a second progress record on a non-Safeguarding course and a third on Course 31
  const [otherCourse] = await db
    .select({ id: coursesTable.id })
    .from(coursesTable)
    .where(eq(coursesTable.title, "Infection Prevention & Control"));
  assert.ok(otherCourse, "Infection Prevention & Control course must exist");

  const [progOther] = await db
    .insert(progressTable)
    .values({
      userId: carerId,
      courseId: otherCourse.id,
      status: "completed",
      progressPercent: 100,
      quizScore: 85,
      completedAt: new Date("2026-02-10T10:00:00.000Z"),
    })
    .returning({ id: progressTable.id });
  createdExtraProgressIds.push(progOther.id);

  // Snapshot original progress row on courseId (Safeguarding Adults #13) before flagging/signing off
  const [beforeProg] = await db.select().from(progressTable).where(eq(progressTable.id, progressId));

  // Insert one open flag on Safeguarding Adults (#13) and one on the other course
  const [sgFlag] = await db
    .insert(quizRetakeFlagsTable)
    .values({
      progressId,
      userId: carerId,
      courseId,
      reason: "Test Safeguarding retake flag",
      originalQuizScore: beforeProg.quizScore,
      originalCompletedAt: beforeProg.completedAt,
      originalRenewalDate: beforeProg.renewalDate,
      clearedAt: null,
      retakeQuizScore: null,
    })
    .returning({ id: quizRetakeFlagsTable.id });
  createdFlagIds.push(sgFlag.id);

  const [otherFlag] = await db
    .insert(quizRetakeFlagsTable)
    .values({
      progressId: progOther.id,
      userId: carerId,
      courseId: otherCourse.id,
      reason: "Test non-Safeguarding retake flag",
      originalQuizScore: 85,
      originalCompletedAt: new Date("2026-02-10T10:00:00.000Z"),
      clearedAt: null,
      retakeQuizScore: null,
    })
    .returning({ id: quizRetakeFlagsTable.id });
  createdFlagIds.push(otherFlag.id);

  // List endpoint shows both open flags
  const listBefore = await getReq("/governance/retake-flags", adminCookie);
  assert.equal(listBefore.status, 200);
  const listBeforeData = await listBefore.json() as {
    openCount: number;
    openSafeguardingCount: number;
    flags: Array<{ id: number; resolution: string }>;
  };
  assert.ok(listBeforeData.flags.some((f) => f.id === sgFlag.id && f.resolution === "open"));
  assert.ok(listBeforeData.flags.some((f) => f.id === otherFlag.id && f.resolution === "open"));

  // Bulk Safeguarding sign-off clears #13 flag ONLY, leaving non-Safeguarding flag open
  const bulkRes = await postJson("/governance/retake-flags/sign-off-safeguarding", {}, adminCookie);
  assert.equal(bulkRes.status, 200);
  const bulkBody = await bulkRes.json() as { signedOffCount: number; signedOffBy: string; note: string };
  assert.equal(bulkBody.signedOffCount, 1);
  assert.equal(bulkBody.signedOffBy, adminName);
  assert.equal(bulkBody.note, "Signed off as complete by Registered Manager");

  // Repeat bulk call is idempotent
  const bulkRepeat = await postJson("/governance/retake-flags/sign-off-safeguarding", {}, adminCookie);
  assert.equal(bulkRepeat.status, 200);
  assert.equal(((await bulkRepeat.json()) as { signedOffCount: number }).signedOffCount, 0);

  // Verify DB state of signed-off Safeguarding flag and unchanged progress row
  const [sgFlagAfter] = await db.select().from(quizRetakeFlagsTable).where(eq(quizRetakeFlagsTable.id, sgFlag.id));
  assert.ok(sgFlagAfter.clearedAt, "cleared_at must be set");
  assert.equal(sgFlagAfter.retakeQuizScore, null, "retake_quiz_score must stay NULL for manager sign-offs");
  assert.equal(sgFlagAfter.signedOffBy, adminName);
  assert.equal(sgFlagAfter.signedOffByUserId, adminId);
  assert.equal(sgFlagAfter.signOffNote, "Signed off as complete by Registered Manager");

  const [afterProg] = await db.select().from(progressTable).where(eq(progressTable.id, progressId));
  assert.equal(afterProg.status, beforeProg.status);
  assert.equal(afterProg.quizScore, beforeProg.quizScore);
  assert.equal(afterProg.completedAt?.toISOString(), beforeProg.completedAt?.toISOString());
  assert.equal(afterProg.renewalDate?.toISOString(), beforeProg.renewalDate?.toISOString());

  // Non-Safeguarding flag is still open; sign it off individually
  const [otherFlagMid] = await db.select().from(quizRetakeFlagsTable).where(eq(quizRetakeFlagsTable.id, otherFlag.id));
  assert.equal(otherFlagMid.clearedAt, null);

  const singleRes = await postJson(`/governance/retake-flags/${otherFlag.id}/sign-off`, {}, adminCookie);
  assert.equal(singleRes.status, 200);
  const singleBody = await singleRes.json() as { signedOffCount: number; alreadyCleared: boolean; signedOffBy: string };
  assert.equal(singleBody.signedOffCount, 1);
  assert.equal(singleBody.alreadyCleared, false);
  assert.equal(singleBody.signedOffBy, adminName);

  // Repeat single sign-off is idempotent
  const singleRepeat = await postJson(`/governance/retake-flags/${otherFlag.id}/sign-off`, {}, adminCookie);
  assert.equal(singleRepeat.status, 200);
  const singleRepeatBody = await singleRepeat.json() as { signedOffCount: number; alreadyCleared: boolean };
  assert.equal(singleRepeatBody.signedOffCount, 0);
  assert.equal(singleRepeatBody.alreadyCleared, true);

  // Training matrix CSV now treats the signed-off course as Completed with Retake Required = No
  const csvRes = await getReq("/governance/training-matrix/export.csv", adminCookie);
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  const carerSgLine = csvText
    .split(/\r?\n/)
    .find((line) => line.includes(carerName) && line.includes("Safeguarding Adults") && !line.includes("Standard 10"));
  assert.ok(carerSgLine, "Expected Safeguarding Adults row in matrix CSV");
  assert.match(carerSgLine, /,Completed,/);
  assert.match(carerSgLine, /,No,/);
});
