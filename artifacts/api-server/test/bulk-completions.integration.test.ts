import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import { db, pool, usersTable, coursesTable, progressTable, bulkCompletionDeclarationsTable,
  competencyAssessmentHistoryTable, quizzesTable, clientsTable, clientStaffAssignmentsTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import app from "../src/app";

const suffix = `${process.pid}-${Date.now()}`;
const pin = "736295";
let server: Server;
let url = "";
let adminCookie = "";
let staffCookie = "";
let adminId = 0;
let staffId = 0;
let otherId = 0;
let unselectedId = 0;
let ids: number[] = [];
let oldCompleted: unknown;
let oldOther: unknown;
let originalIncomplete: typeof progressTable.$inferSelect;
let declarationId = 0;
async function history(cookie = adminCookie, userId = staffId) {
  return fetch(`${url}/api/users/${userId}/bulk-completions`, { headers: { cookie } });
}
async function exportDeclaration(cookie = adminCookie, userId = staffId, id = declarationId) {
  return fetch(`${url}/api/users/${userId}/bulk-completions/${id}/export`, { headers: { cookie } });
}
async function reverse(courseIds: number[], overrides = {}, userId = staffId, cookie = adminCookie) {
  return post(`/users/${userId}/bulk-completions/${declarationId}/reverse`, cookie, {
    confirmed: true, reason: "Recorded for the wrong training date by mistake.", courseIds, ...overrides,
  });
}
async function post(path: string, cookie: string, data: unknown, signal?: AbortSignal) {
  return fetch(`${url}/api${path}`, { method: "POST",
    headers: { cookie, "content-type": "application/json", "x-forwarded-proto": "https" },
    body: JSON.stringify(data), signal });
}
const payload = (courseIds: number[], overrides = {}) => ({
  userId: staffId, courseIds, completedOn: "2026-11-01",
  note: "Staff member confirmed prior completion; no certificate supplied.", confirmed: true, ...overrides,
});
function assertCompletionResult(value: unknown, recorded: number, preserved: number) {
  assert.ok(value && typeof value === "object");
  const result = value as {
    recorded: number; preserved: number;
    courses: { courseId: number; title: string; outcome: "recorded" | "preserved" }[];
  };
  assert.equal(result.recorded, recorded);
  assert.equal(result.preserved, preserved);
  assert.equal(result.courses.length, recorded + preserved);
  assert.equal(result.courses.filter(course => course.outcome === "recorded").length, recorded);
  assert.equal(result.courses.filter(course => course.outcome === "preserved").length, preserved);
  assert.ok(result.courses.every(course =>
    Number.isInteger(course.courseId) && course.title.length > 0
    && (course.outcome === "recorded" || course.outcome === "preserved")));
  return result.courses;
}
function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let state: "start" | "unquoted" | "quoted" | "after-quote" = "start";
  const pushCell = () => {
    row.push(cell);
    cell = "";
    state = "start";
  };
  const pushRow = () => {
    pushCell();
    rows.push(row);
    row = [];
  };

  for (let index = 0; index < csv.length; index++) {
    const character = csv[index];
    if (state === "quoted") {
      if (character === '"') {
        if (csv[index + 1] === '"') {
          cell += '"';
          index++;
        } else state = "after-quote";
      } else cell += character;
      continue;
    }
    if (state === "after-quote") {
      if (character === ",") pushCell();
      else if (character === "\r" && csv[index + 1] === "\n") {
        pushRow();
        index++;
      } else assert.fail(`Unexpected character after quoted CSV cell: ${JSON.stringify(character)}`);
      continue;
    }
    if (character === '"' && state === "start") state = "quoted";
    else if (character === '"' || character === "\r" || character === "\n") {
      assert.fail(`Unexpected character in unquoted CSV cell: ${JSON.stringify(character)}`);
    } else if (character === ",") pushCell();
    else {
      cell += character;
      state = "unquoted";
    }
  }
  assert.notEqual(state, "quoted", "CSV must not end inside a quoted cell");
  if (csv.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
before(async () => {
  const pinHash = await bcrypt.hash(pin, 4);
  const users = await db.insert(usersTable).values([
    { name: "Bulk disposable admin", email: `bulk-admin-${suffix}@example.test`, role: "admin", pinHash },
    { name: "Bulk disposable staff", email: `bulk-staff-${suffix}@example.test`, role: "trainee", pinHash },
    { name: "Bulk disposable other", email: `bulk-other-${suffix}@example.test`, role: "trainee", pinHash },
    { name: "Bulk disposable unselected", email: `bulk-unselected-${suffix}@example.test`, role: "trainee", pinHash },
  ]).returning();
  [adminId, staffId, otherId, unselectedId] = users.map(u => u.id);
  const courses = await db.insert(coursesTable).values([
    { title: `Bulk normal ${suffix}`, category: "Test", status: "published" },
    { title: `Bulk practical ${suffix}`, category: "Test", status: "published", deliveryMode: "blended", requiresCompetency: true },
    { title: `Bulk completed ${suffix}`, category: "Test", status: "published" },
    { title: `Bulk official ${suffix}`, category: "Test", status: "published", deliveryMode: "external" },
    { title: `Bulk draft ${suffix}`, category: "Test", status: "draft" },
    { title: `Bulk managers ${suffix}`, category: "Test", status: "published", audience: "managers" },
    { title: `Bulk client ${suffix}`, category: "Test", status: "published", clientId: -91357 },
    { title: `Bulk no-record ${suffix}`, category: "Test", status: "published" },
    { title: `Bulk subsequent quiz ${suffix}`, category: "Test", status: "published" },
    { title: `Bulk subsequent renewal ${suffix}`, category: "Test", status: "published" },
    { title: `Bulk other declaration ${suffix}`, category: "Test", status: "published" },
    { title: `Bulk second audit declaration ${suffix}`, category: "Test", status: "published" },
  ]).returning();
  ids = courses.map(c => c.id);
  const records = await db.insert(progressTable).values([
    { userId: staffId, courseId: ids[0], status: "in_progress", progressPercent: 30, quizScore: 42,
      completedWorkbookLessons: { "123": "original revision" }, renewalDate: new Date("2027-11-01") },
    { userId: staffId, courseId: ids[1], status: "not_started", progressPercent: 0 },
    { userId: staffId, courseId: ids[2], status: "completed", progressPercent: 100, quizScore: 95,
      completedAt: new Date("2026-05-01"), competencyEvidence: "Preserve assessment" },
    { userId: otherId, courseId: ids[0], status: "in_progress", progressPercent: 10 },
  ]).returning();
  oldCompleted = records[2]; oldOther = records[3]; originalIncomplete = records[0];
  server = app.listen(0);
  await once(server, "listening");
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const [id, role] of [[adminId, "admin"], [staffId, "staff"]] as const) {
    const result = await post("/auth/login", "", { userId: id, pin });
    assert.equal(result.status, 200);
    const cookie = result.headers.get("set-cookie")!.split(";", 1)[0];
    if (role === "admin") adminCookie = cookie; else staffCookie = cookie;
  }
});
after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  if (ids.length) {
    await db.delete(competencyAssessmentHistoryTable).where(inArray(competencyAssessmentHistoryTable.courseId, ids));
    await db.delete(quizzesTable).where(inArray(quizzesTable.courseId, ids));
    await db.delete(bulkCompletionDeclarationsTable).where(eq(bulkCompletionDeclarationsTable.userId, staffId));
    await db.delete(progressTable).where(inArray(progressTable.courseId, ids));
    await db.delete(coursesTable).where(inArray(coursesTable.id, ids));
  }
  const userIds = [adminId, staffId, otherId, unselectedId].filter(Boolean);
  if (userIds.length) await db.delete(usersTable).where(inArray(usersTable.id, userIds));
  await pool.end();
});

test("anonymous users and ordinary staff cannot bulk-complete training", async () => {
  assert.equal((await post("/progress/bulk-completion", "", payload([ids[0]]))).status, 401);
  assert.equal((await post("/progress/bulk-completion", staffCookie, payload([ids[0]]))).status, 403);
});
test("invalid dates, duplicate courses and absent declaration are rejected without writes", async () => {
  for (const overrides of [{ completedOn: "2099-01-01" }, { completedOn: "2026-02-30" },
    { confirmed: false }, { note: "   " }, { courseIds: [ids[0], ids[0]] }, { courseIds: [] }]) {
    assert.equal((await post("/progress/bulk-completion", adminCookie, payload([ids[0]], overrides))).status, 400);
  }
  const [unchanged] = await db.select().from(progressTable)
    .where(eq(progressTable.userId, staffId));
  assert.equal(unchanged.status, "in_progress");
});
test("a mixed invalid selection fails atomically, including draft, official, manager and unassigned courses", async () => {
  for (const forbidden of [ids[3], ids[4], ids[5], ids[6], 2147483647]) {
    assert.equal((await post("/progress/bulk-completion", adminCookie, payload([ids[0], forbidden]))).status, 400);
    const records = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
    assert.equal(records.find(p => p.courseId === ids[0])?.status, "in_progress");
    assert.equal(records.length, 3);
  }
});
test("bulk records prior knowledge, leaves scores and competence unchanged, and preserves existing completions", async () => {
  const response = await post("/progress/bulk-completion", adminCookie, payload([ids[0], ids[1], ids[2], ids[7]]));
  assert.equal(response.status, 200);
  assert.deepEqual(assertCompletionResult(await response.json(), 3, 1), [
    { courseId: ids[0], title: `Bulk normal ${suffix}`, outcome: "recorded" },
    { courseId: ids[1], title: `Bulk practical ${suffix}`, outcome: "recorded" },
    { courseId: ids[2], title: `Bulk completed ${suffix}`, outcome: "preserved" },
    { courseId: ids[7], title: `Bulk no-record ${suffix}`, outcome: "recorded" },
  ]);
  const records = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  const normal = records.find(p => p.courseId === ids[0])!;
  const practical = records.find(p => p.courseId === ids[1])!;
  assert.equal(normal.status, "completed");
  assert.equal(normal.progressPercent, 100);
  assert.equal(normal.completedAt?.toISOString(), "2026-11-01T00:00:00.000Z");
  assert.equal(normal.completionSource, "external");
  assert.match(normal.externalEvidence!, /^Self-declared prior completion/);
  assert.equal(normal.externalRecordedBy, adminId);
  assert.ok(normal.externalRecordedAt);
  assert.equal(normal.quizScore, 42, "do not invent or alter a quiz result");
  assert.deepEqual(normal.completedWorkbookLessons, { "123": "original revision" });
  assert.equal(normal.renewalDate?.toISOString(), "2027-11-01T00:00:00.000Z");
  assert.equal(practical.competencyConfirmedAt, null);
  assert.equal(practical.competencyEvidence, null);
  assert.deepEqual(records.find(p => p.courseId === ids[2]), oldCompleted);
  assert.equal(records.find(p => p.courseId === ids[7])?.quizScore, null);
  const [other] = await db.select().from(progressTable).where(eq(progressTable.userId, otherId));
  assert.deepEqual(other, oldOther);
});
test("retries preserve every existing completion, including earlier self-declarations", async () => {
  const before = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  const response = await post("/progress/bulk-completion", adminCookie, payload([ids[0], ids[1], ids[2], ids[7]], { completedOn: "2026-10-01" }));
  assert.equal(response.status, 200);
  assert.deepEqual(assertCompletionResult(await response.json(), 0, 4).map(course => course.outcome),
    ["preserved", "preserved", "preserved", "preserved"]);
  const after = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  assert.deepEqual(after, before);
});

test("declaration history and correction are admin-only and scoped to the selected person", async () => {
  const batches = await (await history()).json();
  assert.equal(batches.length, 1, "no duplicate declaration for a no-op retry");
  declarationId = batches[0].id;
  assert.equal(batches[0].recordedBy, adminId);
  assert.equal(batches[0].recordedByName, "Bulk disposable admin");
  assert.deepEqual(batches[0].courses.map((c: { courseId: number }) => c.courseId), [ids[0], ids[1], ids[7]]);
  assert.ok(batches[0].courses.every((c: { eligible: boolean }) => c.eligible));
  assert.equal((await history("")).status, 401);
  assert.equal((await history(staffCookie)).status, 403);
  assert.equal((await reverse([ids[0]], {}, staffId, "")).status, 401);
  assert.equal((await reverse([ids[0]], {}, staffId, staffCookie)).status, 403);
  assert.equal((await reverse([ids[0]], {}, otherId)).status, 404);
  assert.deepEqual(await (await history(adminCookie, otherId)).json(), []);
});

test("declaration history and CSV keep the saved course title after a course edit", async () => {
  const [declaration] = await db.select().from(bulkCompletionDeclarationsTable)
    .where(eq(bulkCompletionDeclarationsTable.id, declarationId));
  assert.ok(declaration);
  const entry = declaration.entries.find(item => item.courseId === ids[0]);
  assert.ok(entry);
  const savedTitle = entry.courseTitle;
  const editedTitle = `Renamed after declaration ${suffix}`;

  await db.update(coursesTable).set({ title: editedTitle }).where(eq(coursesTable.id, ids[0]));
  try {
    const batches = await (await history()).json();
    const recordedCourse = batches.find((batch: { id: number }) => batch.id === declarationId)
      ?.courses.find((course: { courseId: number }) => course.courseId === ids[0]);
    assert.equal(recordedCourse?.title, savedTitle);

    const response = await exportDeclaration();
    assert.equal(response.status, 200);
    const csvBytes = Buffer.from(await response.arrayBuffer());
    const rows = parseCsv(csvBytes.toString("utf8").replace(/^\uFEFF/, ""));
    const exportedCourse = rows.slice(1).find(row => row[4] === String(ids[0]));
    assert.ok(exportedCourse, "CSV should include the declared course");
    assert.equal(exportedCourse[3], savedTitle);
    assert.ok(!rows.flat().includes(editedTitle), "CSV must not use the edited live course title");
  } finally {
    await db.update(coursesTable).set({ title: savedTitle }).where(eq(coursesTable.id, ids[0]));
  }
});

test("declaration CSV export includes audit fields and follows history access rules", async () => {
  const response = await exportDeclaration();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/csv;\s*charset=utf-8/i);
  assert.equal(response.headers.get("content-disposition"),
    `attachment; filename="prior-completion-declaration-${declarationId}.csv"`);
  const csvBytes = Buffer.from(await response.arrayBuffer());
  assert.deepEqual(csvBytes.subarray(0, 3), Buffer.from([0xef, 0xbb, 0xbf]));
  const csv = csvBytes.toString("utf8").replace(/^\uFEFF/, "");
  const [{ recordedAt }] = await (await history()).json();
  for (const value of [
    "Declaration ID", "Staff member", "Staff ID", "Course", "Completion date", "Note",
    "Recording administrator ID", "Recorded at", "Corrected at", "Bulk disposable staff",
    "Bulk disposable admin", "2026-11-01",
    "Staff member confirmed prior completion; no certificate supplied.",
    new Date(recordedAt).toISOString(),
  ]) assert.ok(csv.includes(value), `CSV should contain ${value}`);
  for (const [courseId, title] of [
    [ids[0], `Bulk normal ${suffix}`],
    [ids[1], `Bulk practical ${suffix}`],
    [ids[7], `Bulk no-record ${suffix}`],
  ]) {
    assert.ok(csv.includes(title), `CSV should include ${title}`);
    assert.ok(csv.includes(String(courseId)), `CSV should include course ID ${courseId}`);
  }
  assert.equal((await exportDeclaration("", staffId, declarationId)).status, 401);
  assert.equal((await exportDeclaration(staffCookie)).status, 403);
  assert.equal((await exportDeclaration(adminCookie, otherId)).status, 404);
  assert.equal((await exportDeclaration(adminCookie, staffId, 2147483647)).status, 404);
});

test("declaration CSV exports formula-like notes as valid spreadsheet text", async () => {
  const [declaration] = await db.select().from(bulkCompletionDeclarationsTable)
    .where(eq(bulkCompletionDeclarationsTable.id, declarationId));
  assert.ok(declaration);
  const originalNote = declaration.note;
  const notes = [
    '=SUM(1, "2,3")',
    "+SUM(1,2)",
    "-1+1",
    "@SUM(A1:A2)",
    ' \t=HYPERLINK("https://example.test","Open, me")',
  ];

  try {
    for (const note of notes) {
      await db.update(bulkCompletionDeclarationsTable).set({ note })
        .where(eq(bulkCompletionDeclarationsTable.id, declarationId));
      const responses = [
        await exportDeclaration(),
        await fetch(`${url}/api/users/${staffId}/bulk-completions/export`, {
          headers: { cookie: adminCookie },
        }),
      ];

      for (const response of responses) {
        assert.equal(response.status, 200);
        const bytes = Buffer.from(await response.arrayBuffer());
        assert.deepEqual(bytes.subarray(0, 3), Buffer.from([0xef, 0xbb, 0xbf]));
        const rows = parseCsv(bytes.toString("utf8").replace(/^\uFEFF/, ""));
        assert.equal(rows.length, 4, "the header and all three course rows should parse");
        assert.ok(rows.every(row => row.length === 14), "every parsed CSV row should have 14 columns");
        assert.deepEqual(rows.slice(1).map(row => row[6]), Array(3).fill(`'${note}`));
      }
    }
  } finally {
    await db.update(bulkCompletionDeclarationsTable).set({ note: originalNote })
      .where(eq(bulkCompletionDeclarationsTable.id, declarationId));
  }
});

test("course titles export as spreadsheet text in all audit CSV routes", async () => {
  const formulaTitle = '=HYPERLINK("https://example.test","Course, title")';
  const [course] = await db.insert(coursesTable).values({
    title: formulaTitle, category: "Test", status: "published",
  }).returning();
  let createdDeclarationId: number | undefined;

  try {
    const created = await post("/progress/bulk-completion", adminCookie, payload(
      [course.id],
      { userId: otherId, completedOn: "2026-11-01" },
    ));
    assert.equal(created.status, 200, await created.text());

    const declarations = await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, otherId));
    const declaration = declarations.find(batch =>
      batch.entries.some(entry => entry.courseId === course.id));
    assert.ok(declaration, "the submitted course title should be saved in a declaration");
    createdDeclarationId = declaration.id;

    const responses = [
      await fetch(`${url}/api/users/${otherId}/bulk-completions/${declaration.id}/export`, {
        headers: { cookie: adminCookie },
      }),
      await fetch(`${url}/api/users/${otherId}/bulk-completions/export`, {
        headers: { cookie: adminCookie },
      }),
      await fetch(`${url}/api/bulk-completions/export?userIds=${otherId}`, {
        headers: { cookie: adminCookie },
      }),
    ];

    for (const response of responses) {
      assert.equal(response.status, 200);
      const csv = (await response.text()).replace(/^\uFEFF/, "");
      const rows = parseCsv(csv);
      const courseColumn = rows[0].indexOf("Course");
      const courseIdColumn = rows[0].indexOf("Course ID");
      assert.ok(courseColumn >= 0 && courseIdColumn >= 0, "CSV should include course columns");
      const courseRow = rows.slice(1).find(row => row[courseIdColumn] === String(course.id));
      assert.ok(courseRow, "CSV should contain the declared course row");
      assert.equal(courseRow[courseColumn], `'${formulaTitle}`,
        "the formula marker should be neutralized while embedded CSV punctuation remains intact");
    }
  } finally {
    const createdDeclarations = await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, otherId));
    const declarationsToDelete = createdDeclarations.filter(batch =>
      batch.id === createdDeclarationId || batch.entries.some(entry => entry.courseId === course.id));
    for (const batch of declarationsToDelete) {
      await db.delete(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.id, batch.id));
    }
    await db.delete(progressTable).where(eq(progressTable.courseId, course.id));
    await db.delete(coursesTable).where(eq(coursesTable.id, course.id));
  }
});

test("correction requires a reason, confirmation and the exact reviewed course list", async () => {
  const before = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  for (const overrides of [{ confirmed: false }, { reason: " " }, { courseIds: [] },
    { courseIds: [ids[0], ids[0]] }]) {
    assert.equal((await reverse([ids[0], ids[1], ids[7]], overrides)).status, 400);
  }
  assert.equal((await reverse([ids[0], ids[1], ids[2], ids[7]])).status, 409);
  assert.deepEqual(await db.select().from(progressTable).where(eq(progressTable.userId, staffId)), before);
});

test("a later practical assessment invalidates a stale preview without any partial reversal", async () => {
  const assessment = await post("/progress/competency", adminCookie, {
    userId: staffId, courseId: ids[1], confirmedAt: "2026-11-01",
    evidence: "Observed by qualified assessor; signed record kept separately.",
    expiresAt: "2027-11-01", revoke: false,
  });
  assert.equal(assessment.status, 204);
  const before = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  assert.equal((await reverse([ids[0], ids[1], ids[7]])).status, 409);
  assert.deepEqual(await db.select().from(progressTable).where(eq(progressTable.userId, staffId)), before);
});

test("correction restores incomplete progress, retains new rows and leaves evidence and other people untouched", async () => {
  const before = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  const assessmentsBefore = await db.select().from(competencyAssessmentHistoryTable)
    .where(eq(competencyAssessmentHistoryTable.userId, staffId));
  const preview = (await (await history()).json())[0];
  assert.deepEqual(preview.courses.filter((c: { eligible: boolean }) => c.eligible).map((c: { courseId: number }) => c.courseId), [ids[0], ids[7]]);
  const response = await reverse([ids[0], ids[7]]);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { reversed: 2, preserved: 1 });
  const records = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  const restored = records.find(p => p.courseId === ids[0])!;
  assert.deepEqual({ ...restored, updatedAt: originalIncomplete.updatedAt }, originalIncomplete,
    "restore all previous completion fields while preserving the score, expiry, workbook and row identity");
  const retainedNew = records.find(p => p.courseId === ids[7])!;
  assert.equal(retainedNew.id, before.find(p => p.courseId === ids[7])!.id);
  assert.equal(retainedNew.status, "not_started");
  assert.equal(retainedNew.progressPercent, 0);
  assert.equal(retainedNew.completedAt, null);
  assert.equal(retainedNew.completionSource, null);
  assert.deepEqual(records.find(p => p.courseId === ids[1]), before.find(p => p.courseId === ids[1]));
  assert.deepEqual(records.find(p => p.courseId === ids[2]), oldCompleted);
  assert.deepEqual(await db.select().from(competencyAssessmentHistoryTable)
    .where(eq(competencyAssessmentHistoryTable.userId, staffId)), assessmentsBefore);
  assert.deepEqual((await db.select().from(progressTable).where(eq(progressTable.userId, otherId)))[0], oldOther);
  const corrected = (await (await history()).json())[0];
  assert.ok(corrected.reversedAt);
  assert.equal(corrected.reversedByName, "Bulk disposable admin");
  assert.match(corrected.reversalReason, /by mistake/);
  assert.deepEqual(corrected.courses.map((c: { outcome: string }) => c.outcome), ["reversed", "preserved", "reversed"]);
  const correctedExport = await exportDeclaration();
  assert.equal(correctedExport.status, 200);
  const correctedCsv = (await correctedExport.text()).replace(/^\uFEFF/, "");
  assert.ok(correctedCsv.includes(new Date(corrected.reversedAt).toISOString()));
  assert.ok(correctedCsv.includes("Bulk disposable admin"));
  assert.ok(correctedCsv.includes("Recorded for the wrong training date by mistake."));
  const [audit] = await db.select().from(bulkCompletionDeclarationsTable).where(eq(bulkCompletionDeclarationsTable.id, declarationId));
  assert.equal(audit.entries.length, 3, "original declaration snapshots remain in the audit");
  assert.equal(audit.reversedBy, adminId);
  assert.equal((await reverse([ids[0], ids[7]])).status, 409);
});

test("all-declarations CSV includes every audit row for one staff member and remains admin-only", async () => {
  const secondDeclaration = await post("/progress/bulk-completion", adminCookie,
    payload([ids[11]], { completedOn: "2026-11-05", note: "Second prior completion for the audit." }));
  assert.equal(secondDeclaration.status, 200);
  const response = await fetch(`${url}/api/users/${staffId}/bulk-completions/export`, {
    headers: { cookie: adminCookie },
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/csv;\s*charset=utf-8/i);
  assert.equal(response.headers.get("content-disposition"),
    `attachment; filename="prior-completion-declarations-${staffId}.csv"`);
  const csvBytes = Buffer.from(await response.arrayBuffer());
  assert.deepEqual(csvBytes.subarray(0, 3), Buffer.from([0xef, 0xbb, 0xbf]));
  const csv = csvBytes.toString("utf8").replace(/^\uFEFF/, "");
  const rows = csv.split(/\r?\n/);
  assert.equal(rows.length, 5, "one header, three first-declaration courses, and one second-declaration course");
  assert.equal(rows.filter(row => row.startsWith(`"${declarationId}"`)).length, 3);
  const filteredResponse = await fetch(
    `${url}/api/users/${staffId}/bulk-completions/export?startDate=2026-11-05&endDate=2026-11-05`,
    { headers: { cookie: adminCookie } },
  );
  assert.equal(filteredResponse.status, 200);
  const filteredRows = (await filteredResponse.text()).replace(/^\uFEFF/, "").split(/\r?\n/);
  assert.equal(filteredRows.length, 2, "both inclusive bounds select only the declaration completed that day");
  assert.ok(filteredRows[1].includes("2026-11-05"));
  assert.ok(!filteredRows[1].includes("2026-11-01"));

  const startOnlyResponse = await fetch(
    `${url}/api/users/${staffId}/bulk-completions/export?startDate=2026-11-05`,
    { headers: { cookie: adminCookie } },
  );
  assert.equal(startOnlyResponse.status, 200);
  assert.equal((await startOnlyResponse.text()).replace(/^\uFEFF/, "").split(/\r?\n/).length, 2,
    "the optional start bound excludes older declarations");

  for (const [query, message] of [
    ["startDate=2026-02-30", /valid completion dates/i],
    ["startDate=2026-11-06&endDate=2026-11-05", /end completion date/i],
  ] as const) {
    const invalidResponse = await fetch(
      `${url}/api/users/${staffId}/bulk-completions/export?${query}`,
      { headers: { cookie: adminCookie } },
    );
    assert.equal(invalidResponse.status, 400);
    assert.match((await invalidResponse.json()).error, message);
  }

  const historyRows = await (await history()).json();
  const firstBatch = historyRows.find((batch: { id: number }) => batch.id === declarationId);
  const latestBatch = historyRows.find((batch: { id: number }) => batch.id !== declarationId);
  assert.ok(firstBatch?.reversedAt);
  assert.ok(latestBatch);
  for (const value of [
    "Declaration ID", "Staff member", "Staff ID", "Course", "Course ID", "Completion date", "Note",
    "Recorded by", "Recording administrator ID", "Recorded at", "Corrected at",
    "Correcting administrator", "Correction reason",
    "Bulk disposable staff", "Bulk disposable admin",
    `Bulk second audit declaration ${suffix}`, String(ids[11]), "2026-11-05",
    "Second prior completion for the audit.", new Date(latestBatch.recordedAt).toISOString(),
    new Date(firstBatch.reversedAt).toISOString(), "Recorded for the wrong training date by mistake.",
  ]) assert.ok(csv.includes(value), `CSV should contain ${value}`);
  assert.equal((await fetch(`${url}/api/users/${staffId}/bulk-completions/export`)).status, 401);
  assert.equal((await fetch(`${url}/api/users/${staffId}/bulk-completions/export`, {
    headers: { cookie: staffCookie },
  })).status, 403);
  assert.equal((await fetch(`${url}/api/users/${staffId}/bulk-completions/export?startDate=2026-11-01`, {
    headers: { cookie: staffCookie },
  })).status, 403, "date filters do not make the audit export available to non-admin staff");
  const otherResponse = await fetch(`${url}/api/users/${otherId}/bulk-completions/export`, {
    headers: { cookie: adminCookie },
  });
  assert.equal(otherResponse.status, 200);
  const otherCsv = (await otherResponse.text()).replace(/^\uFEFF/, "");
  assert.equal(otherCsv.split(/\r?\n/).length, 1, "a staff member with no declarations gets only the CSV header");
  assert.ok(!otherCsv.includes("Bulk disposable staff"));
});

test("correction reasons export as spreadsheet text in single and all-declarations CSVs", async () => {
  const [declaration] = await db.select().from(bulkCompletionDeclarationsTable)
    .where(eq(bulkCompletionDeclarationsTable.id, declarationId));
  assert.ok(declaration);
  const originalReason = declaration.reversalReason;
  const reasons = [
    "=SUM(1,2)",
    "+SUM(1,2)",
    "-SUM(1,2)",
    "@SUM(A1:A2)",
    ' \t=HYPERLINK("https://example.test","Open, me")',
  ];

  try {
    for (const reason of reasons) {
      // The correction endpoint trims reasons; directly set this stored audit value
      // to cover legacy/imported records with leading whitespace as well.
      await db.update(bulkCompletionDeclarationsTable).set({ reversalReason: reason })
        .where(eq(bulkCompletionDeclarationsTable.id, declarationId));
      const responses = [
        await exportDeclaration(),
        await fetch(`${url}/api/users/${staffId}/bulk-completions/export`, {
          headers: { cookie: adminCookie },
        }),
      ];

      for (const response of responses) {
        assert.equal(response.status, 200);
        const rows = parseCsv((await response.text()).replace(/^\uFEFF/, ""));
        const reasonColumn = rows[0].indexOf("Correction reason");
        assert.ok(reasonColumn >= 0, "CSV should include the correction reason column");
        const declarationRows = rows.slice(1).filter(row => row[0] === String(declarationId));
        assert.equal(declarationRows.length, 3, "all rows for the corrected declaration should be included");
        assert.deepEqual(declarationRows.map(row => row[reasonColumn]), Array(3).fill(`'${reason}`));
      }
    }
  } finally {
    await db.update(bulkCompletionDeclarationsTable).set({ reversalReason: originalReason })
      .where(eq(bulkCompletionDeclarationsTable.id, declarationId));
  }
});

test("selected-staff audit CSV includes only selected staff and remains admin-only", async () => {
  const otherDeclaration = await post("/progress/bulk-completion", adminCookie,
    payload([ids[10]], { userId: otherId, completedOn: "2026-11-06", note: "Selected staff audit declaration." }));
  assert.equal(otherDeclaration.status, 200);
  const unselectedDeclaration = await post("/progress/bulk-completion", adminCookie,
    payload([ids[10]], { userId: unselectedId, completedOn: "2026-11-07", note: "Unselected staff must not appear." }));
  assert.equal(unselectedDeclaration.status, 200);

  const query = new URLSearchParams();
  query.append("userIds", String(staffId));
  query.append("userIds", String(otherId));
  const response = await fetch(`${url}/api/bulk-completions/export?${query}`, {
    headers: { cookie: adminCookie },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-disposition"),
    'attachment; filename="prior-completion-audit.csv"');
  const rows = parseCsv((await response.text()).replace(/^\uFEFF/, ""));
  const staffColumn = rows[0].indexOf("Staff member");
  const staffIdColumn = rows[0].indexOf("Staff ID");
  const courseColumn = rows[0].indexOf("Course");
  const completionDateColumn = rows[0].indexOf("Completion date");
  const noteColumn = rows[0].indexOf("Note");
  const recordedByColumn = rows[0].indexOf("Recorded by");
  const recordedAtColumn = rows[0].indexOf("Recorded at");
  assert.ok([staffColumn, staffIdColumn, courseColumn, completionDateColumn, noteColumn,
    recordedByColumn, recordedAtColumn].every(column => column >= 0));
  const dataRows = rows.slice(1);
  assert.equal(dataRows.length, 5, "all four selected-staff declarations' course rows are included");
  assert.ok(dataRows.every(row => [staffId, otherId].includes(Number(row[staffIdColumn]))));
  assert.ok(dataRows.some(row => row[staffColumn] === "Bulk disposable staff"));
  const selectedOtherRow = dataRows.find(row => row[staffColumn] === "Bulk disposable other");
  assert.ok(selectedOtherRow);
  assert.equal(selectedOtherRow[courseColumn], `Bulk other declaration ${suffix}`);
  assert.equal(selectedOtherRow[completionDateColumn], "2026-11-06");
  assert.equal(selectedOtherRow[noteColumn], "Selected staff audit declaration.");
  assert.equal(selectedOtherRow[recordedByColumn], "Bulk disposable admin");
  assert.ok(selectedOtherRow[recordedAtColumn]);
  assert.ok(!rows.flat().includes("Bulk disposable unselected"));
  assert.ok(!rows.flat().includes("Unselected staff must not appear."));

  const singleSelection = await fetch(`${url}/api/bulk-completions/export?userIds=${otherId}`, {
    headers: { cookie: adminCookie },
  });
  assert.equal(singleSelection.status, 200);
  const singleRows = parseCsv((await singleSelection.text()).replace(/^\uFEFF/, ""));
  assert.equal(singleRows.length, 2, "a single selected staff member is accepted and scoped");
  assert.equal(singleRows[1][staffIdColumn], String(otherId));

  assert.equal((await fetch(`${url}/api/bulk-completions/export?userIds=${staffId}`)).status, 401);
  assert.equal((await fetch(`${url}/api/bulk-completions/export?userIds=${staffId}`, {
    headers: { cookie: staffCookie },
  })).status, 403);
  assert.equal((await fetch(`${url}/api/bulk-completions/export?userIds=${staffId}&userIds=${staffId}`, {
    headers: { cookie: adminCookie },
  })).status, 400);
  assert.equal((await fetch(`${url}/api/bulk-completions/export?userIds=2147483647`, {
    headers: { cookie: adminCookie },
  })).status, 400);
});

test("later quiz passes and renewals are preserved, and separate declarations cannot be mixed", async () => {
  assert.equal((await post("/progress/bulk-completion", adminCookie, payload([ids[8], ids[9]]))).status, 200);
  const protectedBatch = (await (await history()).json())[0];
  assert.equal((await post("/progress/bulk-completion", adminCookie, payload([ids[10]]))).status, 200);
  const siblingBatch = (await (await history()).json())[0];
  await db.insert(quizzesTable).values({
    courseId: ids[8], passingScore: 80, questions: [{ question: "Test?", options: ["Yes", "No"], correctAnswer: 0 }],
  });
  assert.equal((await post(`/courses/${ids[8]}/quiz/submit`, staffCookie, { userId: staffId, answers: [0] })).status, 200);
  assert.equal((await post("/progress/external-completion", adminCookie, {
    userId: staffId, courseId: ids[9], completedOn: "2026-11-02", renewOn: "2027-11-02",
    evidence: "Renewed with genuine provider certificate ABC",
  })).status, 200);
  const before = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  declarationId = protectedBatch.id;
  assert.equal((await reverse([ids[8], ids[9]])).status, 409);
  declarationId = siblingBatch.id;
  assert.equal((await reverse([ids[8]])).status, 409, "a different declaration cannot own these courses");
  assert.deepEqual(await db.select().from(progressTable).where(eq(progressTable.userId, staffId)), before);
  assert.equal(before.find(p => p.courseId === ids[8])!.quizScore, 100);
  assert.equal(before.find(p => p.courseId === ids[9])!.renewalDate?.toISOString().slice(0, 10), "2027-11-02");
  const simultaneous = await Promise.all([reverse([ids[10]]), reverse([ids[10]])]);
  assert.deepEqual(simultaneous.map(response => response.status).sort(), [200, 409],
    "only one administrator can reverse the same declaration");
  const after = await db.select().from(progressTable).where(eq(progressTable.userId, staffId));
  assert.deepEqual(after.filter(p => p.courseId !== ids[10]), before.filter(p => p.courseId !== ids[10]),
    "a valid correction cannot affect any other declaration");
});

test("a declaration insert failure rolls back every earlier bulk progress write", async () => {
  let learnerId = 0;
  let courseIds: number[] = [];
  let triggerCreated = false;
  let functionCreated = false;
  const injectionId = `${process.pid}_${Date.now()}`;
  const triggerName = `bulk_failure_${injectionId}`;
  const functionName = `bulk_failure_fn_${injectionId}`;
  try {
    const [learner] = await db.insert(usersTable).values({
      name: "Bulk rollback disposable learner",
      email: `bulk-rollback-${suffix}@example.test`, role: "trainee",
    }).returning();
    learnerId = learner.id;
    const courses = await db.insert(coursesTable).values(
      ["existing progress", "pre-existing completion", "first placeholder", "second placeholder"].map(label => ({
        title: `Bulk rollback ${label} ${suffix}`, category: "Test", status: "published",
      })),
    ).returning();
    courseIds = courses.map(course => course.id).sort((a, b) => a - b);
    const [original] = await db.insert(progressTable).values({
      userId: learnerId, courseId: courseIds[0], status: "in_progress", progressPercent: 35, quizScore: 27,
    }).returning();
    const [preExistingCompletion] = await db.insert(progressTable).values({
      userId: learnerId, courseId: courseIds[1], status: "completed", progressPercent: 100,
      quizScore: 91, completedAt: new Date("2026-04-15T00:00:00.000Z"),
      completionSource: "external", externalEvidence: "Completed with prior provider evidence.",
      externalRecordedBy: adminId, externalRecordedAt: new Date("2026-04-16T00:00:00.000Z"),
      completedWorkbookLessons: { "lesson-1": "revision-a" }, renewalDate: new Date("2027-04-15T00:00:00.000Z"),
    }).returning();

    // Fail only this learner's declaration insert, after the handler has
    // updated the incomplete row and materialised both missing progress rows.
    // The pre-existing completion must remain untouched throughout.
    await pool.query(`
      CREATE FUNCTION "${functionName}"() RETURNS trigger
      LANGUAGE plpgsql AS $body$
      BEGIN
        IF NEW.user_id = TG_ARGV[0]::integer THEN
          RAISE EXCEPTION 'Injected disposable bulk declaration failure';
        END IF;
        RETURN NEW;
      END;
      $body$;
    `);
    functionCreated = true;
    await pool.query(`
      CREATE TRIGGER "${triggerName}"
      BEFORE INSERT ON bulk_completion_declarations
      FOR EACH ROW EXECUTE FUNCTION "${functionName}"('${learnerId}');
    `);
    triggerCreated = true;

    const retryPayload = payload(courseIds, {
      userId: learnerId, completedOn: "2026-10-17",
      note: "Disposable declaration to verify transaction rollback.",
    });
    const failed = await post("/progress/bulk-completion", adminCookie, retryPayload);
    assert.equal(failed.status, 500, "a database failure must be returned as an explicit server failure");
    assert.deepEqual(await failed.json(), {
      error: "Bulk completions could not be saved. No changes were saved. Please try again.",
    }, "transaction failures must have a stable, non-sensitive response");

    const afterFailure = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
    assert.deepEqual(afterFailure, [original, preExistingCompletion],
      "the update and both placeholder inserts must roll back while the pre-existing completion stays byte-for-byte unchanged");
    assert.deepEqual(await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, learnerId)), [],
    "a failed transaction must not leave a declaration");

    await pool.query(`DROP TRIGGER "${triggerName}" ON bulk_completion_declarations`);
    triggerCreated = false;
    await pool.query(`DROP FUNCTION "${functionName}"()`);
    functionCreated = false;

    const retried = await post("/progress/bulk-completion", adminCookie, retryPayload);
    assert.equal(retried.status, 200);
    assertCompletionResult(await retried.json(), 3, 1);
    const finalProgress = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
    assert.equal(finalProgress.length, 4, "the successful retry must create one row per selected course");
    assert.ok(finalProgress.every(record => record.status === "completed"));
    assert.deepEqual(finalProgress.find(record => record.courseId === courseIds[1]), preExistingCompletion,
      "retry must not alter or re-record the pre-existing completion");
    assert.equal((await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, learnerId))).length, 1);
    const [declaration] = await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
    assert.deepEqual(declaration.entries.map(entry => entry.courseId), [courseIds[0], courseIds[2], courseIds[3]],
      "the retry declaration must exclude the completion that was already present");
    assert.equal(declaration.completedOn, retryPayload.completedOn,
      "the retry declaration must retain the submitted completion date");
    assert.equal(declaration.note, retryPayload.note,
      "the retry declaration must retain the submitted note");
  } finally {
    if (triggerCreated) await pool.query(`DROP TRIGGER IF EXISTS "${triggerName}" ON bulk_completion_declarations`);
    if (functionCreated) await pool.query(`DROP FUNCTION IF EXISTS "${functionName}"()`);
    if (learnerId) {
      await db.delete(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
      await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
      await db.delete(usersTable).where(eq(usersTable.id, learnerId));
    }
    if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
  }
});

test("a later progress write failure rolls back earlier bulk progress writes", async () => {
  let learnerId = 0;
  let courseIds: number[] = [];
  let triggerCreated = false;
  let functionCreated = false;
  const injectionId = `${process.pid}_${Date.now()}`;
  const triggerName = `bulk_progress_failure_${injectionId}`;
  const functionName = `bulk_progress_failure_fn_${injectionId}`;
  try {
    const [learner] = await db.insert(usersTable).values({
      name: "Bulk progress rollback disposable learner",
      email: `bulk-progress-rollback-${suffix}@example.test`, role: "trainee",
    }).returning();
    learnerId = learner.id;
    const courses = await db.insert(coursesTable).values(
      ["existing progress", "pre-existing completion", "failing placeholder", "later placeholder"].map(label => ({
        title: `Bulk progress rollback ${label} ${suffix}`, category: "Test", status: "published",
      })),
    ).returning();
    courseIds = courses.map(course => course.id).sort((a, b) => a - b);
    const [original] = await db.insert(progressTable).values({
      userId: learnerId, courseId: courseIds[0], status: "in_progress", progressPercent: 35, quizScore: 27,
    }).returning();
    const [preExistingCompletion] = await db.insert(progressTable).values({
      userId: learnerId, courseId: courseIds[1], status: "completed", progressPercent: 100,
      quizScore: 91, completedAt: new Date("2026-04-15T00:00:00.000Z"),
      completionSource: "external", externalEvidence: "Completed with prior provider evidence.",
      externalRecordedBy: adminId, externalRecordedAt: new Date("2026-04-16T00:00:00.000Z"),
      completedWorkbookLessons: { "lesson-1": "revision-a" }, renewalDate: new Date("2027-04-15T00:00:00.000Z"),
    }).returning();

    // Fail only the third selected course's update. The first course has
    // already been updated, the pre-existing completion was skipped, and this
    // course's placeholder has been inserted.
    await pool.query(`
      CREATE FUNCTION "${functionName}"() RETURNS trigger
      LANGUAGE plpgsql AS $body$
      BEGIN
        IF NEW.user_id = TG_ARGV[0]::integer AND NEW.course_id = TG_ARGV[1]::integer THEN
          RAISE EXCEPTION 'Injected disposable bulk progress failure';
        END IF;
        RETURN NEW;
      END;
      $body$;
    `);
    functionCreated = true;
    await pool.query(`
      CREATE TRIGGER "${triggerName}"
      BEFORE UPDATE ON progress
      FOR EACH ROW EXECUTE FUNCTION "${functionName}"('${learnerId}', '${courseIds[2]}');
    `);
    triggerCreated = true;

    const retryPayload = payload(courseIds, {
      userId: learnerId, note: "Disposable progress failure to verify transaction rollback.",
    });
    const failed = await post("/progress/bulk-completion", adminCookie, retryPayload);
    assert.equal(failed.status, 500, "a database failure must be returned as an explicit server failure");
    assert.deepEqual(await failed.json(), {
      error: "Bulk completions could not be saved. No changes were saved. Please try again.",
    }, "transaction failures must have a stable, non-sensitive response");

    const afterFailure = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
    assert.deepEqual(afterFailure, [original, preExistingCompletion],
      "the incomplete update and both new placeholders must roll back while the existing completion stays byte-for-byte unchanged");
    assert.deepEqual(await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, learnerId)), [],
    "a failed progress write must not leave a declaration");

    await pool.query(`DROP TRIGGER "${triggerName}" ON progress`);
    triggerCreated = false;
    await pool.query(`DROP FUNCTION "${functionName}"()`);
    functionCreated = false;

    const retried = await post("/progress/bulk-completion", adminCookie, retryPayload);
    assert.equal(retried.status, 200);
    assertCompletionResult(await retried.json(), 3, 1);
    const finalProgress = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
    assert.equal(finalProgress.length, 4, "the successful retry must create one row per selected course");
    assert.ok(finalProgress.every(record => record.status === "completed"));
    assert.deepEqual(finalProgress.find(record => record.courseId === courseIds[1]), preExistingCompletion,
      "retry must not alter or re-record the pre-existing completion");
    const [declaration] = await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
    assert.ok(declaration);
    assert.deepEqual(declaration.entries.map(entry => entry.courseId), [courseIds[0], courseIds[2], courseIds[3]],
      "the retry declaration must exclude the completion that was already present");
  } finally {
    if (triggerCreated) await pool.query(`DROP TRIGGER IF EXISTS "${triggerName}" ON progress`);
    if (functionCreated) await pool.query(`DROP FUNCTION IF EXISTS "${functionName}"()`);
    if (learnerId) {
      await db.delete(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
      await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
      await db.delete(usersTable).where(eq(usersTable.id, learnerId));
    }
    if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
  }
});

test("overlapping bulk declarations attribute each course once without deadlock",
  { timeout: 20_000 }, async () => {
    let learnerId = 0;
    let courseIds: number[] = [];
    const requests: Promise<Response>[] = [];
    const gate = await pool.connect();
    try {
      const [learner] = await db.insert(usersTable).values({
        name: "Bulk overlapping disposable learner",
        email: `bulk-overlap-${suffix}@example.test`, role: "trainee",
      }).returning();
      learnerId = learner.id;
      const courses = await db.insert(coursesTable).values(
        ["first only", "shared absent", "shared existing", "second only"].map(label => ({
          title: `Bulk overlap ${label} ${suffix}`, category: "Test", status: "published",
        })),
      ).returning();
      courseIds = courses.map(course => course.id).sort((a, b) => a - b);
      const [firstOnly, sharedAbsent, sharedExisting, secondOnly] = courseIds;
      const [incomplete] = await db.insert(progressTable).values({
        userId: learnerId, courseId: sharedExisting, status: "in_progress", progressPercent: 25,
      }).returning();

      await gate.query("BEGIN");
      const { rows: [{ pid: gatePid }] } = await gate.query<{ pid: number }>(
        "SELECT pg_backend_pid() AS pid");
      await gate.query("SELECT id FROM progress WHERE id = $1 FOR UPDATE", [incomplete.id]);
      const waitForProgressBlocker = async (blockerPid: number) => {
        const deadline = Date.now() + 5_000;
        while (Date.now() < deadline) {
          const { rows } = await pool.query<{ pid: number }>(
            `SELECT pid FROM pg_stat_activity
             WHERE $1 = ANY(pg_blocking_pids(pid))
               AND query ILIKE '%"progress"%'
             LIMIT 1`, [blockerPid]);
          if (rows.length) return rows[0].pid;
          await delay(20);
        }
        assert.fail(`Bulk request did not reach the progress lock held by backend ${blockerPid}`);
      };

      // Opposite shared-course ordering exercises the route's consistent lock
      // order. The first request writes its earlier rows, then pauses at the
      // existing-row gate, retaining its uncommitted shared-absent insert.
      const firstNote = "First overlapping disposable declaration.";
      const secondNote = "Second overlapping disposable declaration.";
      requests.push(post("/progress/bulk-completion", adminCookie,
        payload([sharedExisting, sharedAbsent, firstOnly], { userId: learnerId, note: firstNote }),
        AbortSignal.timeout(10_000)));
      const firstPid = await waitForProgressBlocker(gatePid);

      requests.push(post("/progress/bulk-completion", adminCookie,
        payload([sharedAbsent, sharedExisting, secondOnly], { userId: learnerId, note: secondNote }),
        AbortSignal.timeout(10_000)));
      const secondPid = await waitForProgressBlocker(firstPid);
      assert.notEqual(secondPid, firstPid, "two independent request transactions must overlap");
      // Releasing the gate only after observing BOTH lock waits makes this
      // deterministic: request two must preserve request one's shared courses.
      await gate.query("COMMIT");
      const responses = await Promise.all(requests);
      for (const response of responses) assert.equal(response.status, 200,
        "both overlapping requests must finish successfully without deadlock");
      const counts = await Promise.all(responses.map(response => response.json()));
      assertCompletionResult(counts[0], 3, 0);
      assertCompletionResult(counts[1], 1, 2);
      assert.equal(counts.reduce((total, count) => total + count.recorded, 0), 4);
      assert.equal(counts.reduce((total, count) => total + count.preserved, 0), 2);

      const records = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
      assert.equal(records.length, 4, "exactly one progress row per distinct selected course");
      assert.deepEqual(records.map(record => record.courseId).sort((a, b) => a - b), courseIds);
      assert.equal(records.find(record => record.courseId === sharedExisting)!.id, incomplete.id);
      const declarations = await db.select().from(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
      assert.equal(declarations.length, 2, "each request must create its own declaration");
      const first = declarations.find(declaration => declaration.note === firstNote)!;
      const second = declarations.find(declaration => declaration.note === secondNote)!;
      assert.ok(first);
      assert.ok(second);
      assert.deepEqual(first.entries.map(entry => entry.courseId), [firstOnly, sharedAbsent, sharedExisting]);
      assert.deepEqual(second.entries.map(entry => entry.courseId), [secondOnly]);
      assert.deepEqual([first.entries.length, second.entries.length], counts.map(count => count.recorded),
        "each response's recorded count must match its own declaration");

      for (const record of records) {
        const owners = declarations.filter(declaration =>
          declaration.entries.some(entry => entry.courseId === record.courseId));
        assert.equal(owners.length, 1, "every completion belongs to exactly one declaration");
        const owner = owners[0];
        const entries = owner.entries.filter(entry => entry.courseId === record.courseId);
        assert.equal(entries.length, 1, "a declaration cannot count a course twice");
        assert.equal(entries[0].progressId, record.id);
        assert.deepEqual(entries[0].recordedSnapshot, JSON.parse(JSON.stringify(record)),
          "the other request must preserve the winner's entire completion snapshot");
        assert.equal(owner.recordedBy, adminId);
        assert.equal(record.status, "completed");
        assert.equal(record.progressPercent, 100);
        assert.equal(record.completedAt?.toISOString(), "2026-11-01T00:00:00.000Z");
        assert.equal(record.completionSource, "external");
        assert.equal(record.externalRecordedBy, adminId);
        assert.ok(record.externalEvidence?.endsWith(owner.note));
      }
    } finally {
      // Release the database barrier before draining requests, even on failure.
      // Cleanup is restricted to this test's disposable learner and courses.
      try {
        await gate.query("ROLLBACK");
      } finally {
        gate.release();
        await Promise.allSettled(requests);
        if (learnerId) {
          await db.delete(bulkCompletionDeclarationsTable)
            .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
          await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
          await db.delete(usersTable).where(eq(usersTable.id, learnerId));
        }
        if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
      }
    }
  });

test("an external completion inserted during a blocked bulk request survives a later write failure",
  { timeout: 20_000 }, async () => {
    let learnerId = 0;
    let courseIds: number[] = [];
    let triggerCreated = false;
    let functionCreated = false;
    let externalRequest: Promise<Response> | undefined;
    let bulkRequest: Promise<Response> | undefined;
    const gate = await pool.connect();
    const injectionId = `${process.pid}_${Date.now()}`;
    const triggerName = `bulk_external_insert_race_${injectionId}`;
    const functionName = `bulk_external_insert_race_fn_${injectionId}`;
    const advisoryKey = `${process.pid * 1_000_000 + Date.now() % 1_000_000}`;
    try {
      const [learner] = await db.insert(usersTable).values({
        name: "Bulk external insert race disposable learner",
        email: `bulk-external-insert-race-${suffix}@example.test`, role: "trainee",
      }).returning();
      learnerId = learner.id;
      const courses = await db.insert(coursesTable).values(
        ["earlier bulk write", "new external completion", "later failing write"].map(label => ({
          title: `Bulk external insert race ${label} ${suffix}`, category: "Test", status: "published",
        })),
      ).returning();
      courseIds = courses.map(course => course.id).sort((a, b) => a - b);
      const [earlierCourseId, externalCourseId, failingCourseId] = courseIds;
      const [original] = await db.insert(progressTable).values({
        userId: learnerId, courseId: earlierCourseId, status: "in_progress", progressPercent: 35, quizScore: 27,
      }).returning();
      assert.equal((await db.select().from(progressTable)
        .where(eq(progressTable.courseId, externalCourseId))).length, 0,
      "the provider completion must insert a previously absent progress row");

      await pool.query(`
        CREATE FUNCTION "${functionName}"() RETURNS trigger
        LANGUAGE plpgsql AS $body$
        BEGIN
          IF NEW.user_id = TG_ARGV[0]::integer
             AND NEW.course_id = TG_ARGV[1]::integer
             AND TG_OP = 'INSERT' THEN
            PERFORM pg_advisory_xact_lock(TG_ARGV[3]::bigint);
          END IF;
          IF NEW.user_id = TG_ARGV[0]::integer
             AND NEW.course_id = TG_ARGV[2]::integer
             AND TG_OP = 'UPDATE' THEN
            RAISE EXCEPTION 'Injected later disposable bulk progress failure';
          END IF;
          RETURN NEW;
        END;
        $body$;
      `);
      functionCreated = true;
      await pool.query(`
        CREATE TRIGGER "${triggerName}"
        AFTER INSERT OR UPDATE ON progress
        FOR EACH ROW EXECUTE FUNCTION "${functionName}"(
          '${learnerId}', '${externalCourseId}', '${failingCourseId}', '${advisoryKey}'
        );
      `);
      triggerCreated = true;

      await gate.query("BEGIN");
      const { rows: [{ pid: gatePid }] } = await gate.query<{ pid: number }>(
        "SELECT pg_backend_pid() AS pid");
      await gate.query("SELECT pg_advisory_xact_lock($1::bigint)", [advisoryKey]);

      externalRequest = post("/progress/external-completion", adminCookie, {
        userId: learnerId, courseId: externalCourseId, completedOn: "2026-10-15",
        renewOn: "2027-10-15", evidence: "Verified provider certificate, newly inserted external winner",
      }, AbortSignal.timeout(10_000));
      const waitForProgressBlocker = async (blockerPid: number) => {
        const deadline = Date.now() + 5_000;
        while (Date.now() < deadline) {
          const { rows } = await pool.query<{ pid: number }>(
            `SELECT pid FROM pg_stat_activity
             WHERE $1 = ANY(pg_blocking_pids(pid))
               AND query ILIKE '%progress%'
             LIMIT 1`, [blockerPid]);
          if (rows.length) return rows[0].pid;
          await delay(20);
        }
        assert.fail(`External completion did not reach the advisory lock held by backend ${blockerPid}`);
      };
      const externalPid = await waitForProgressBlocker(gatePid);

      bulkRequest = post("/progress/bulk-completion", adminCookie,
        payload(courseIds, {
          userId: learnerId, note: "Disposable prior completion to verify inserted provider row survives rollback.",
        }), AbortSignal.timeout(10_000));
      const deadline = Date.now() + 5_000;
      let bulkBlockedOnExternal = false;
      while (Date.now() < deadline) {
        const { rows } = await pool.query<{ pid: number }>(
          `SELECT pid FROM pg_stat_activity
           WHERE $1 = ANY(pg_blocking_pids(pid))
             AND query ILIKE '%progress%'
           LIMIT 1`, [externalPid]);
        if (rows.length) {
          bulkBlockedOnExternal = true;
          break;
        }
        await delay(20);
      }
      assert.ok(bulkBlockedOnExternal,
        "bulk must wait on the newly inserted provider row after performing its earlier write");

      await gate.query("COMMIT");
      const externalResponse = await externalRequest;
      assert.equal(externalResponse.status, 200);

      const failed = await bulkRequest;
      assert.equal(failed.status, 500, "the later course write failure must be a server failure");
      assert.deepEqual(await failed.json(), {
        error: "Bulk completions could not be saved. No changes were saved. Please try again.",
      });

      const records = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
      assert.equal(records.length, 2, "the bulk placeholder for its failing course must roll back");
      assert.deepEqual(records.find(record => record.courseId === earlierCourseId), original,
        "the bulk update performed before the lock wait must roll back");
      const externalCompletion = records.find(record => record.courseId === externalCourseId)!;
      assert.equal(externalCompletion.status, "completed");
      assert.equal(externalCompletion.progressPercent, 100);
      assert.equal(externalCompletion.completedAt?.toISOString(), "2026-10-15T00:00:00.000Z");
      assert.equal(externalCompletion.completionSource, "external");
      assert.equal(externalCompletion.externalEvidence,
        "Verified provider certificate, newly inserted external winner");
      assert.equal(externalCompletion.externalRecordedBy, adminId);
      assert.ok(externalCompletion.externalRecordedAt);
      assert.equal(externalCompletion.renewalDate?.toISOString(), "2027-10-15T00:00:00.000Z");
      assert.deepEqual(await db.select().from(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId)), [],
      "a failed bulk transaction must not leave its declaration audit");
    } finally {
      try {
        await gate.query("ROLLBACK");
      } finally {
        gate.release();
        await Promise.allSettled([externalRequest, bulkRequest].filter(Boolean) as Promise<Response>[]);
        if (triggerCreated) await pool.query(`DROP TRIGGER IF EXISTS "${triggerName}" ON progress`);
        if (functionCreated) await pool.query(`DROP FUNCTION IF EXISTS "${functionName}"()`);
        if (learnerId) {
          await db.delete(bulkCompletionDeclarationsTable)
            .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
          await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
          await db.delete(usersTable).where(eq(usersTable.id, learnerId));
        }
        if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
      }
    }
  });

for (const eligibilityUpdate of [
  { label: "unpublish", column: "status", value: "draft" },
  { label: "switch to external delivery", column: "delivery_mode", value: "external" },
] as const) {
test(`a concurrent ${eligibilityUpdate.label} waits for the whole bulk declaration`,
  { timeout: 20_000 }, async () => {
  let learnerId = 0;
  let courseIds: number[] = [];
  const requests: Promise<Response>[] = [];
  const gate = await pool.connect();
  const updater = await pool.connect();
  let declarationPid = 0;
  let updatePromise: ReturnType<typeof updater.query<{ id: number }>> | undefined;
  try {
    const [learner] = await db.insert(usersTable).values({
      name: "Bulk unpublish race disposable learner",
      email: `bulk-unpublish-race-${suffix}@example.test`, role: "trainee",
    }).returning();
    learnerId = learner.id;
    const courses = await db.insert(coursesTable).values(
      ["course being unpublished", "eligible sibling"].map(label => ({
        title: `Bulk unpublish race ${label} ${suffix}`, category: "Test", status: "published",
      })),
    ).returning();
    courseIds = courses.map(course => course.id).sort((a, b) => a - b);
    const [unpublishingCourseId, siblingCourseId] = courseIds;

    // Hold the eligibility row so the declaration can be observed queued for
    // its FOR SHARE lock before the concurrent unpublish is queued behind it.
    await gate.query("BEGIN");
    const { rows: [{ pid: gatePid }] } = await gate.query<{ pid: number }>(
      "SELECT pg_backend_pid() AS pid");
    await gate.query("SELECT id FROM courses WHERE id = $1 FOR UPDATE", [unpublishingCourseId]);

    const declaration = post("/progress/bulk-completion", adminCookie,
      payload([unpublishingCourseId, siblingCourseId], {
        userId: learnerId, note: "Disposable declaration racing a course unpublish.",
      }), AbortSignal.timeout(10_000));
    requests.push(declaration);

    const deadline = Date.now() + 5_000;
    while (Date.now() < deadline) {
      const { rows } = await pool.query<{ pid: number }>(
        `SELECT pid FROM pg_stat_activity
         WHERE $1 = ANY(pg_blocking_pids(pid))
           AND query ILIKE '%courses%'
         LIMIT 1`, [gatePid]);
      if (rows.length) {
        declarationPid = rows[0].pid;
        break;
      }
      await delay(20);
    }
    assert.ok(declarationPid, "bulk declaration must reach the selected course lock");

    await updater.query("BEGIN");
    const { rows: [{ pid: updaterPid }] } = await updater.query<{ pid: number }>(
      "SELECT pg_backend_pid() AS pid");
    updatePromise = updater.query<{ id: number }>(
      `UPDATE courses SET ${eligibilityUpdate.column} = $1 WHERE id = $2 RETURNING id`,
      [eligibilityUpdate.value, unpublishingCourseId],
    );

    let updateQueuedBehindDeclaration = false;
    const updateDeadline = Date.now() + 5_000;
    while (Date.now() < updateDeadline) {
      const { rows: [{ blocked }] } = await pool.query<{ blocked: boolean }>(
        "SELECT $1::int = ANY(pg_blocking_pids($2::int)) AS blocked",
        [declarationPid, updaterPid],
      );
      if (blocked) {
        updateQueuedBehindDeclaration = true;
        break;
      }
      await delay(20);
    }
    assert.ok(updateQueuedBehindDeclaration,
      "the eligibility update must wait behind the declaration's course lock");

    await gate.query("COMMIT");
    const response = await declaration;
    assert.equal(response.status, 200,
      "the declaration must complete using the eligible courses it locked");
    assertCompletionResult(await response.json(), 2, 0);
    const updated = await updatePromise;
    assert.deepEqual(updated.rows, [{ id: unpublishingCourseId }]);
    await updater.query("COMMIT");

    const records = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
    assert.equal(records.length, 2, "both selected courses must have progress rows");
    assert.deepEqual(records.map(record => record.courseId).sort((a, b) => a - b), courseIds,
      "progress must cover exactly the selected courses");
    assert.ok(records.every(record => record.status === "completed"),
      "the transaction must not leave a partially completed selection");
    assert.ok(records.every(record => record.completionSource === "external"
      && record.completedAt?.toISOString().slice(0, 10) === "2026-11-01"),
    "each progress record must match the successful prior-completion declaration");
    const declarations = await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
    assert.equal(declarations.length, 1, "the successful declaration must have one audit row");
    assert.deepEqual(declarations[0].entries.map(entry => entry.courseId), courseIds,
      "the audit must include both courses from the locked eligible selection");
    const [unpublished] = await db.select().from(coursesTable)
      .where(eq(coursesTable.id, unpublishingCourseId));
    assert.equal(unpublished[eligibilityUpdate.column === "status" ? "status" : "deliveryMode"],
      eligibilityUpdate.value, "the queued eligibility change must finish afterward");
  } finally {
    // Release both barriers before draining pending work, even if an
    // assertion fails, so no disposable request or connection stays blocked.
    try {
      await gate.query("ROLLBACK");
    } finally {
      await Promise.allSettled([...requests, ...(updatePromise ? [updatePromise] : [])]);
      try {
        await updater.query("ROLLBACK");
      } finally {
        gate.release();
        updater.release();
      }
    }
    if (learnerId) {
      await db.delete(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
      await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
      await db.delete(usersTable).where(eq(usersTable.id, learnerId));
    }
    if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
  }
});
}

test("a manager eligibility change waits for the whole bulk declaration",
  { timeout: 20_000 }, async () => {
  let learnerId = 0;
  let courseIds: number[] = [];
  const requests: Promise<Response>[] = [];
  const gate = await pool.connect();
  const updater = await pool.connect();
  let declarationPid = 0;
  let updatePromise: ReturnType<typeof updater.query<{ id: number }>> | undefined;
  try {
    const [learner] = await db.insert(usersTable).values({
      name: "Bulk manager eligibility race disposable learner",
      email: `bulk-manager-eligibility-race-${suffix}@example.test`,
      role: "trainee", managesCarers: true,
    }).returning();
    learnerId = learner.id;
    const courses = await db.insert(coursesTable).values([
      {
        title: `Bulk manager-only race ${suffix}`, category: "Test",
        status: "published", audience: "managers",
      },
      {
        title: `Bulk ordinary race ${suffix}`, category: "Test",
        status: "published",
      },
    ]).returning();
    courseIds = courses.map(course => course.id).sort((a, b) => a - b);
    const managerCourseId = courses.find(course => course.audience === "managers")!.id;

    // Hold a selected course so the request can first acquire its shared
    // learner lock, then pause while a change to managesCarers queues behind it.
    await gate.query("BEGIN");
    const { rows: [{ pid: gatePid }] } = await gate.query<{ pid: number }>(
      "SELECT pg_backend_pid() AS pid");
    await gate.query("SELECT id FROM courses WHERE id = $1 FOR UPDATE", [managerCourseId]);

    const declaration = post("/progress/bulk-completion", adminCookie,
      payload(courseIds, {
        userId: learnerId, note: "Disposable declaration racing manager eligibility.",
      }), AbortSignal.timeout(10_000));
    requests.push(declaration);

    const deadline = Date.now() + 5_000;
    while (Date.now() < deadline) {
      const { rows } = await pool.query<{ pid: number }>(
        `SELECT pid FROM pg_stat_activity
         WHERE $1 = ANY(pg_blocking_pids(pid))
           AND query ILIKE '%courses%'
         LIMIT 1`, [gatePid]);
      if (rows.length) {
        declarationPid = rows[0].pid;
        break;
      }
      await delay(20);
    }
    assert.ok(declarationPid, "declaration must reach the course lock after locking the learner");

    await updater.query("BEGIN");
    const { rows: [{ pid: updaterPid }] } = await updater.query<{ pid: number }>(
      "SELECT pg_backend_pid() AS pid");
    updatePromise = updater.query<{ id: number }>(
      "UPDATE users SET manages_carers = false WHERE id = $1 RETURNING id",
      [learnerId],
    );

    let updateQueuedBehindDeclaration = false;
    const updateDeadline = Date.now() + 5_000;
    while (Date.now() < updateDeadline) {
      const { rows: [{ blocked }] } = await pool.query<{ blocked: boolean }>(
        "SELECT $1::int = ANY(pg_blocking_pids($2::int)) AS blocked",
        [declarationPid, updaterPid],
      );
      if (blocked) {
        updateQueuedBehindDeclaration = true;
        break;
      }
      await delay(20);
    }
    assert.ok(updateQueuedBehindDeclaration,
      "the manager eligibility change must wait behind the declaration");

    await gate.query("COMMIT");
    const response = await declaration;
    assert.equal(response.status, 200,
      "the declaration must use the manager eligibility it locked");
    assertCompletionResult(await response.json(), 2, 0);
    const updated = await updatePromise;
    assert.deepEqual(updated.rows, [{ id: learnerId }]);
    await updater.query("COMMIT");

    const records = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
    assert.equal(records.length, 2, "both courses must be completed together");
    assert.deepEqual(records.map(record => record.courseId).sort((a, b) => a - b), courseIds);
    assert.ok(records.every(record => record.status === "completed"),
      "the manager-only and ordinary course must both be recorded");
    const declarations = await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
    assert.equal(declarations.length, 1, "the successful declaration must have one audit row");
    assert.deepEqual(declarations[0].entries.map(entry => entry.courseId), courseIds,
      "the audit must contain the complete selected course set");
    const [updatedLearner] = await db.select().from(usersTable).where(eq(usersTable.id, learnerId));
    assert.equal(updatedLearner.managesCarers, false,
      "the queued eligibility change must complete after the declaration");
  } finally {
    try {
      await gate.query("ROLLBACK");
    } finally {
      await Promise.allSettled([...requests, ...(updatePromise ? [updatePromise] : [])]);
      try {
        await updater.query("ROLLBACK");
      } finally {
        gate.release();
        updater.release();
      }
    }
    if (learnerId) {
      await db.delete(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
      await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
      await db.delete(usersTable).where(eq(usersTable.id, learnerId));
    }
    if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
  }
});

for (const eligibilityUpdate of [
  { label: "unpublish", column: "status", value: "draft" },
  { label: "switch to external delivery", column: "delivery_mode", value: "external" },
] as const) {
test(`bulk rejects the whole selection after a concurrent ${eligibilityUpdate.label}`,
  { timeout: 20_000 }, async () => {
  let learnerId = 0;
  let courseIds: number[] = [];
  let declaration: Promise<Response> | undefined;
  const gate = await pool.connect();
  try {
    const [learner] = await db.insert(usersTable).values({
      name: "Bulk changed eligibility disposable learner",
      email: `bulk-changed-eligibility-${suffix}-${eligibilityUpdate.column}@example.test`,
      role: "trainee",
    }).returning();
    learnerId = learner.id;
    const courses = await db.insert(coursesTable).values(
      ["course changing eligibility", "eligible sibling"].map(label => ({
        title: `Bulk changed eligibility ${label} ${suffix} ${eligibilityUpdate.column}`,
        category: "Test", status: "published",
      })),
    ).returning();
    courseIds = courses.map(course => course.id).sort((a, b) => a - b);
    const [changedCourseId] = courseIds;

    // Commit the eligibility update only after the declaration is observed
    // waiting for its shared lock on the changed course.
    await gate.query("BEGIN");
    const { rows: [{ pid: gatePid }] } = await gate.query<{ pid: number }>(
      "SELECT pg_backend_pid() AS pid");
    await gate.query(
      `UPDATE courses SET ${eligibilityUpdate.column} = $1 WHERE id = $2`,
      [eligibilityUpdate.value, changedCourseId],
    );

    declaration = post("/progress/bulk-completion", adminCookie,
      payload(courseIds, {
        userId: learnerId, note: "Disposable declaration racing a committed course change.",
      }), AbortSignal.timeout(10_000));

    let declarationBlockedOnUpdate = false;
    const deadline = Date.now() + 5_000;
    while (Date.now() < deadline) {
      const { rows } = await pool.query<{ blocked: boolean }>(
        `SELECT $1::int = ANY(pg_blocking_pids(pid)) AS blocked
         FROM pg_stat_activity
         WHERE query ILIKE '%courses%'
           AND $1::int = ANY(pg_blocking_pids(pid))
         LIMIT 1`, [gatePid]);
      if (rows.some(row => row.blocked)) {
        declarationBlockedOnUpdate = true;
        break;
      }
      await delay(20);
    }
    assert.ok(declarationBlockedOnUpdate,
      "the declaration must wait for the in-flight eligibility update");

    await gate.query("COMMIT");
    const response = await declaration;
    assert.equal(response.status, 400,
      "the declaration must reject the selection after eligibility changes");
    assert.match((await response.json()).error, /unavailable/i);

    const [changedCourse] = await db.select().from(coursesTable)
      .where(eq(coursesTable.id, changedCourseId));
    assert.equal(changedCourse[eligibilityUpdate.column === "status" ? "status" : "deliveryMode"],
      eligibilityUpdate.value, "the eligibility change must remain committed");
    assert.deepEqual(await db.select().from(progressTable)
      .where(eq(progressTable.userId, learnerId)), [],
    "a rejected selection must not create or update any progress");
    assert.deepEqual(await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, learnerId)), [],
    "a rejected selection must not leave a declaration audit");
  } finally {
    try {
      await gate.query("ROLLBACK");
    } finally {
      gate.release();
      await declaration?.catch(() => undefined);
      if (learnerId) {
        await db.delete(bulkCompletionDeclarationsTable)
          .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
        await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
        await db.delete(usersTable).where(eq(usersTable.id, learnerId));
      }
      if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
    }
  }
});
}

test("a bulk declaration rejects atomically when its client assignment is removed first",
  { timeout: 20_000 }, async () => {
  let learnerId = 0;
  let clientId = 0;
  let courseId = 0;
  let declaration: Promise<Response> | undefined;
  const remover = await pool.connect();
  try {
    const [learner] = await db.insert(usersTable).values({
      name: "Bulk assignment race disposable learner",
      email: `bulk-assignment-race-${suffix}@example.test`, role: "trainee",
    }).returning();
    learnerId = learner.id;
    const [client] = await db.insert(clientsTable).values({
      name: `Bulk assignment race client ${suffix}`,
    }).returning();
    clientId = client.id;
    const [course] = await db.insert(coursesTable).values({
      title: `Bulk assignment race course ${suffix}`,
      category: "Test",
      status: "published",
      clientId,
    }).returning();
    courseId = course.id;
    await db.insert(clientStaffAssignmentsTable).values({ clientId, userId: learnerId });

    // Hold assignment removal open so the declaration must wait for the
    // assignment row and evaluate eligibility after the removal commits.
    await remover.query("BEGIN");
    const { rows: [{ pid: removerPid }] } = await remover.query<{ pid: number }>(
      "SELECT pg_backend_pid() AS pid");
    await remover.query(
      "DELETE FROM client_staff_assignments WHERE client_id = $1 AND user_id = $2",
      [clientId, learnerId],
    );

    declaration = post("/progress/bulk-completion", adminCookie,
      payload([courseId], {
        userId: learnerId, note: "Disposable declaration racing an assignment removal.",
      }), AbortSignal.timeout(10_000));

    let declarationBlockedOnRemoval = false;
    const deadline = Date.now() + 5_000;
    while (Date.now() < deadline) {
      const { rows } = await pool.query<{ blocked: boolean }>(
        `SELECT $1::int = ANY(pg_blocking_pids(pid)) AS blocked
         FROM pg_stat_activity
         WHERE query ILIKE '%client_staff_assignments%'
           AND $1::int = ANY(pg_blocking_pids(pid))
         LIMIT 1`, [removerPid]);
      if (rows.some(row => row.blocked)) {
        declarationBlockedOnRemoval = true;
        break;
      }
      await delay(20);
    }
    assert.ok(declarationBlockedOnRemoval,
      "the declaration must wait for the in-flight assignment removal");

    await remover.query("COMMIT");
    const response = await declaration;
    assert.equal(response.status, 400,
      "the declaration must reject after its client assignment is removed");
    assert.match((await response.json()).error, /unavailable|unassigned/i);

    assert.deepEqual(await db.select().from(clientStaffAssignmentsTable)
      .where(eq(clientStaffAssignmentsTable.userId, learnerId)), [],
    "the assignment removal must remain committed");
    assert.deepEqual(await db.select().from(progressTable)
      .where(eq(progressTable.userId, learnerId)), [],
    "a rejected declaration must not create progress");
    assert.deepEqual(await db.select().from(bulkCompletionDeclarationsTable)
      .where(eq(bulkCompletionDeclarationsTable.userId, learnerId)), [],
    "a rejected declaration must not leave an audit record");
  } finally {
    try {
      await remover.query("ROLLBACK");
    } finally {
      remover.release();
      await declaration?.catch(() => undefined);
      if (learnerId) {
        await db.delete(clientStaffAssignmentsTable)
          .where(eq(clientStaffAssignmentsTable.userId, learnerId));
        await db.delete(bulkCompletionDeclarationsTable)
          .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
        await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
        await db.delete(usersTable).where(eq(usersTable.id, learnerId));
      }
      if (courseId) await db.delete(coursesTable).where(eq(coursesTable.id, courseId));
      if (clientId) await db.delete(clientsTable).where(eq(clientsTable.id, clientId));
    }
  }
});

for (const source of ["quiz", "external"] as const) {
  for (const existingRow of [true, false]) {
    test(`bulk preserves a concurrent ${source} completion with ${existingRow ? "existing" : "absent"} progress`,
      { timeout: 20_000 }, async () => {
        const courses = await db.insert(coursesTable).values([
          { title: `Bulk concurrent ${source} ${existingRow} ${suffix}`, category: "Test",
            status: "published", deliveryMode: "blended", requiresCompetency: true },
          { title: `Bulk concurrent sibling ${source} ${existingRow} ${suffix}`, category: "Test", status: "published" },
        ]).returning();
        const [winningCourseId, siblingCourseId] = courses.map(course => course.id);
        ids.push(winningCourseId, siblingCourseId);
        if (existingRow) await db.insert(progressTable).values({
          userId: staffId, courseId: winningCourseId, status: "in_progress",
          progressPercent: 25, quizScore: 12,
        });
        const declarationsBefore = await db.select().from(bulkCompletionDeclarationsTable)
          .where(eq(bulkCompletionDeclarationsTable.userId, staffId));
        const writer = await pool.connect();
        let bulk: Promise<Response> | undefined;
        try {
          await writer.query("BEGIN");
          const { rows: [{ pid: writerPid }] } = await writer.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
          // Write the winning completion on a separate connection, but do not
          // commit it yet. PostgreSQL still exposes the old incomplete row (or
          // no row) to ordinary reads. No production test hooks are needed.
          const winnerDb = drizzle(writer);
          const completion = {
            status: "completed", progressPercent: 100,
            quizScore: source === "quiz" ? 96 : 42,
            completedAt: new Date("2026-10-15T12:34:56.000Z"),
            completionSource: source === "external" ? "external" : null,
            externalEvidence: source === "external" ? "Verified provider certificate, concurrent winner" : null,
            externalRecordedBy: source === "external" ? adminId : null,
            externalRecordedAt: source === "external" ? new Date("2026-10-16T10:20:30.000Z") : null,
            renewalDate: source === "external" ? new Date("2027-10-15T00:00:00.000Z") : null,
            competencyConfirmedAt: new Date("2026-10-14T09:00:00.000Z"),
            competencyExpiresAt: new Date("2027-10-14T00:00:00.000Z"),
            competencyEvidence: "Observed practical assessment, concurrent winner",
            competencyRecordedBy: adminId,
            completedWorkbookLessons: { "concurrent-lesson": "verified workbook revision" },
            completedLessonChecks: { "concurrent-lesson": "verified check revision" },
            updatedAt: new Date("2026-10-16T10:20:31.000Z"),
          };
          const [winner] = existingRow
            ? await winnerDb.update(progressTable).set(completion)
              .where(eq(progressTable.courseId, winningCourseId)).returning()
            : await winnerDb.insert(progressTable)
              .values({ userId: staffId, courseId: winningCourseId, ...completion }).returning();
          assert.ok(winner);
          const [visibleBeforeCommit] = await db.select().from(progressTable)
            .where(eq(progressTable.courseId, winningCourseId));
          assert.equal(visibleBeforeCommit?.status, existingRow ? "in_progress" : undefined);

          bulk = post("/progress/bulk-completion", adminCookie,
            payload([siblingCourseId, winningCourseId]), AbortSignal.timeout(10_000));
          // Poll a database lock barrier, NOT a timing sleep: bulk must have
          // passed course selection and reached its progress write/row lock
          // while the winner is still uncommitted. This covers both the
          // unique-key insert conflict and the existing-row FOR UPDATE path.
          let blocked = false;
          const deadline = Date.now() + 5_000;
          while (Date.now() < deadline) {
            const waiting = await pool.query(
              `SELECT 1 FROM pg_stat_activity
               WHERE $1 = ANY(pg_blocking_pids(pid))
                 AND query ILIKE '%"progress"%'
               LIMIT 1`, [writerPid]);
            if (waiting.rowCount) {
              blocked = true;
              break;
            }
            await delay(20);
          }
          assert.ok(blocked, "bulk must reach progress persistence before the winning completion commits");
          await writer.query("COMMIT");

          const response = await bulk;
          assert.equal(response.status, 200);
          const coursesOutcomes = assertCompletionResult(await response.json(), 1, 1);
          assert.deepEqual(coursesOutcomes.map(course => [course.courseId, course.outcome]),
            [[winningCourseId, "preserved"], [siblingCourseId, "recorded"]]);
          const records = await db.select().from(progressTable)
            .where(inArray(progressTable.courseId, [winningCourseId, siblingCourseId]));
          assert.equal(records.length, 2, "one progress row per selected course");
          assert.deepEqual(records.find(record => record.courseId === winningCourseId), winner,
            "preserve the entire committed winner, including score, evidence, dates, competence and row identity");
          const sibling = records.find(record => record.courseId === siblingCourseId)!;
          assert.equal(sibling.status, "completed");
          assert.equal(sibling.progressPercent, 100);
          assert.equal(sibling.completionSource, "external");
          assert.equal(sibling.completedAt?.toISOString(), "2026-11-01T00:00:00.000Z");
          assert.equal(sibling.externalRecordedBy, adminId);
          assert.match(sibling.externalEvidence!, /Self-declared prior completion/);
          assert.equal(sibling.quizScore, null);
          const declarationsAfter = await db.select().from(bulkCompletionDeclarationsTable)
            .where(eq(bulkCompletionDeclarationsTable.userId, staffId));
          const added = declarationsAfter.filter(row => !declarationsBefore.some(before => before.id === row.id));
          assert.equal(added.length, 1);
          assert.deepEqual(added[0].entries.map(entry => entry.courseId), [siblingCourseId],
            "the preserved winner must not be claimed by the declaration audit");
          assert.equal(added[0].entries[0].progressId, sibling.id);
          assert.deepEqual(added[0].entries[0].previous, {
            status: "not_started", progressPercent: 0, completedAt: null,
            completionSource: null, externalEvidence: null,
            externalRecordedBy: null, externalRecordedAt: null,
          });
          assert.deepEqual(added[0].entries[0].recordedSnapshot, JSON.parse(JSON.stringify(sibling)));
        } finally {
          // Roll back before draining the request so a failed barrier/assertion
          // cannot leave the HTTP handler waiting on a disposable fixture lock.
          try {
            await writer.query("ROLLBACK");
          } finally {
            writer.release();
            await bulk?.catch(() => undefined);
          }
        }
      });
  }
}

test("a bulk declaration racing a reversal preserves ownership and reversal history",
  { timeout: 20_000 }, async () => {
    let learnerId = 0;
    let courseIds: number[] = [];
    let originalDeclarationId = 0;
    const requests: Promise<Response>[] = [];
    const gate = await pool.connect();
    try {
      const [learner] = await db.insert(usersTable).values({
        name: "Bulk reversal race disposable learner",
        email: `bulk-reversal-race-${suffix}@example.test`, role: "trainee",
      }).returning();
      learnerId = learner.id;
      const courses = await db.insert(coursesTable).values(
        ["overlap first", "overlap second", "new course"].map(label => ({
          title: `Bulk reversal race ${label} ${suffix}`, category: "Test", status: "published",
        })),
      ).returning();
      courseIds = courses.map(course => course.id).sort((a, b) => a - b);
      const [firstCourseId, secondCourseId, newCourseId] = courseIds;
      const previousRows = await db.insert(progressTable).values([
        { userId: learnerId, courseId: firstCourseId, status: "in_progress", progressPercent: 35 },
        { userId: learnerId, courseId: secondCourseId, status: "not_started", progressPercent: 0 },
      ]).returning();

      const initial = await post("/progress/bulk-completion", adminCookie,
        payload([firstCourseId, secondCourseId], {
          userId: learnerId, note: "Initial declaration for reversal race test.",
        }));
      assert.equal(initial.status, 200);
      assertCompletionResult(await initial.json(), 2, 0);
      const [originalDeclaration] = await db.select().from(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
      assert.ok(originalDeclaration);
      originalDeclarationId = originalDeclaration.id;

      await gate.query("BEGIN");
      const { rows: [{ pid: gatePid }] } = await gate.query<{ pid: number }>(
        "SELECT pg_backend_pid() AS pid");
      await gate.query(
        "SELECT id FROM progress WHERE user_id = $1 ORDER BY course_id FOR UPDATE", [learnerId]);

      const reversal = post(
        `/users/${learnerId}/bulk-completions/${originalDeclarationId}/reverse`,
        adminCookie,
        { confirmed: true, reason: "Correcting the mistaken prior declaration.", courseIds: [firstCourseId, secondCourseId] },
        AbortSignal.timeout(10_000),
      );
      requests.push(reversal);

      const waitForProgressBlocker = async (blockerPid: number, excludePid?: number) => {
        const deadline = Date.now() + 5_000;
        while (Date.now() < deadline) {
          const { rows } = await pool.query<{ pid: number; query: string }>(
            `SELECT pid, query FROM pg_stat_activity
             WHERE $1 = ANY(pg_blocking_pids(pid))
               AND query ILIKE '%"progress"%'
               AND ($2::int IS NULL OR pid <> $2)
             LIMIT 1`, [blockerPid, excludePid ?? null]);
          if (rows.length) return rows[0];
          await delay(20);
        }
        assert.fail(`A racing request did not reach the progress lock held by backend ${blockerPid}`);
      };

      // Queue reversal first and observe its actual database wait before
      // starting the declaration. Both handlers must then contend on the
      // same progress rows while the transaction gate remains closed.
      const reversalWaiter = await waitForProgressBlocker(gatePid);
      const declaration = post("/progress/bulk-completion", adminCookie,
        payload([newCourseId, secondCourseId, firstCourseId], {
          userId: learnerId, note: "Declaration racing the reversal.",
        }), AbortSignal.timeout(10_000));
      requests.push(declaration);
      // PostgreSQL queues the second updater behind the first request's row
      // lock, so its direct blocker is the reversal transaction, not the gate.
      const declarationWaiter = await waitForProgressBlocker(reversalWaiter.pid);
      assert.notEqual(declarationWaiter.pid, reversalWaiter.pid,
        "reversal and declaration must be separate blocked database transactions");

      await gate.query("COMMIT");
      const [reversalResponse, declarationResponse] = await Promise.all(requests);
      assert.equal(reversalResponse.status, 200, "the queued reversal must terminate successfully");
      assert.equal(declarationResponse.status, 200, "the queued declaration must terminate successfully");
      const reversalCounts = await reversalResponse.json();
      const declarationCounts = await declarationResponse.json();
      assert.deepEqual(reversalCounts, { reversed: 2, preserved: 0 });
      assertCompletionResult(declarationCounts, 3, 0);

      const declarations = await db.select().from(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
      assert.equal(declarations.length, 2, "both committed operations must have one audit record");
      const reversedBatch = declarations.find(batch => batch.id === originalDeclarationId)!;
      const recordedBatch = declarations.find(batch => batch.note === "Declaration racing the reversal.")!;
      assert.ok(recordedBatch);
      assert.ok(reversedBatch.reversedAt);
      assert.equal(reversedBatch.reversedBy, adminId);
      assert.deepEqual(reversedBatch.reversedCourseIds, [firstCourseId, secondCourseId]);
      assert.equal(reversedBatch.entries.length, reversalCounts.reversed,
        "the reversal response count must match its immutable original audit entries");
      assert.equal(reversalCounts.reversed, reversedBatch.reversedCourseIds.length);
      assert.equal(reversalCounts.preserved,
        reversedBatch.entries.length - reversedBatch.reversedCourseIds.length);
      assert.deepEqual(recordedBatch.entries.map(entry => entry.courseId),
        [firstCourseId, secondCourseId, newCourseId]);
      assert.equal(recordedBatch.entries.length, declarationCounts.recorded,
        "the declaration response count must match its committed audit entries");
      assert.equal(declarationCounts.recorded + declarationCounts.preserved, 3,
        "the declaration response must account for every selected course");

      const records = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
      assert.equal(records.length, 3, "the overlapping requests must leave one progress row per selected course");
      for (const record of records) {
        const activeOwners = declarations.filter(batch => !batch.reversedAt &&
          batch.entries.some(entry => entry.courseId === record.courseId));
        assert.equal(activeOwners.length, 1,
          "each final completion must have exactly one active declaration owner");
        const entry = activeOwners[0].entries.find(item => item.courseId === record.courseId)!;
        assert.equal(entry.progressId, record.id);
        assert.deepEqual(entry.recordedSnapshot, JSON.parse(JSON.stringify(record)),
          "the active declaration snapshot must match committed progress");
        assert.equal(record.status, "completed");
        assert.equal(record.completionSource, "external");
      }
      assert.deepEqual(
        reversedBatch.entries.map(entry => entry.previous),
        previousRows.sort((a, b) => a.courseId - b.courseId).map(record => ({
          status: record.status, progressPercent: record.progressPercent,
          completedAt: record.completedAt?.toISOString() ?? null,
          completionSource: record.completionSource, externalEvidence: record.externalEvidence,
          externalRecordedBy: record.externalRecordedBy,
          externalRecordedAt: record.externalRecordedAt?.toISOString() ?? null,
        })),
        "the reversal history must retain the exact pre-declaration progress",
      );
      assert.equal(recordedBatch.entries.find(entry => entry.courseId === firstCourseId)!.previous.status, "in_progress");
      assert.equal(recordedBatch.entries.find(entry => entry.courseId === secondCourseId)!.previous.status, "not_started");
    } finally {
      // Always open the database gate before waiting for HTTP handlers.
      try {
        await gate.query("ROLLBACK");
      } finally {
        gate.release();
        await Promise.allSettled(requests);
        if (learnerId) {
          await db.delete(bulkCompletionDeclarationsTable)
            .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
          await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
          await db.delete(usersTable).where(eq(usersTable.id, learnerId));
        }
        if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
      }
    }
  });

test("a quiz pass committed during a blocked bulk request survives a later write failure",
  { timeout: 20_000 }, async () => {
    let learnerId = 0;
    let courseIds: number[] = [];
    let triggerCreated = false;
    let functionCreated = false;
    let learnerCookie = "";
    let quizRequest: Promise<Response> | undefined;
    let bulkRequest: Promise<Response> | undefined;
    const gate = await pool.connect();
    const injectionId = `${process.pid}_${Date.now()}`;
    const triggerName = `bulk_quiz_race_${injectionId}`;
    const functionName = `bulk_quiz_race_fn_${injectionId}`;
    const advisoryKey = `${process.pid * 1_000_000 + Date.now() % 1_000_000}`;
    try {
      const pinHash = await bcrypt.hash(pin, 4);
      const [learner] = await db.insert(usersTable).values({
        name: "Bulk quiz race disposable learner",
        email: `bulk-quiz-race-${suffix}@example.test`, role: "trainee", pinHash,
      }).returning();
      learnerId = learner.id;
      const courses = await db.insert(coursesTable).values(
        ["earlier bulk write", "concurrent quiz pass", "later failing write"].map(label => ({
          title: `Bulk quiz race ${label} ${suffix}`, category: "Test", status: "published",
        })),
      ).returning();
      courseIds = courses.map(course => course.id).sort((a, b) => a - b);
      const [earlierCourseId, quizCourseId, failingCourseId] = courseIds;
      const [original] = await db.insert(progressTable).values({
        userId: learnerId, courseId: earlierCourseId, status: "in_progress", progressPercent: 35, quizScore: 27,
      }).returning();
      await db.insert(progressTable).values({
        userId: learnerId, courseId: quizCourseId, status: "in_progress", progressPercent: 20, quizScore: 12,
      });
      await db.insert(quizzesTable).values({
        courseId: quizCourseId, passingScore: 80,
        questions: [{ question: "Pass this test?", options: ["Yes", "No"], correctAnswer: 0 }],
      });
      const login = await post("/auth/login", "", { userId: learnerId, pin });
      assert.equal(login.status, 200);
      learnerCookie = login.headers.get("set-cookie")!.split(";", 1)[0];

      await pool.query(`
        CREATE FUNCTION "${functionName}"() RETURNS trigger
        LANGUAGE plpgsql AS $body$
        BEGIN
          IF NEW.user_id = TG_ARGV[0]::integer
             AND NEW.course_id = TG_ARGV[1]::integer
             AND NEW.quiz_score = 100 THEN
            PERFORM pg_advisory_xact_lock(TG_ARGV[3]::bigint);
          END IF;
          IF NEW.user_id = TG_ARGV[0]::integer AND NEW.course_id = TG_ARGV[2]::integer THEN
            RAISE EXCEPTION 'Injected later disposable bulk progress failure';
          END IF;
          RETURN NEW;
        END;
        $body$;
      `);
      functionCreated = true;
      await pool.query(`
        CREATE TRIGGER "${triggerName}"
        BEFORE UPDATE ON progress
        FOR EACH ROW EXECUTE FUNCTION "${functionName}"(
          '${learnerId}', '${courseIds[1]}', '${courseIds[2]}', '${advisoryKey}'
        );
      `);
      triggerCreated = true;

      await gate.query("BEGIN");
      const { rows: [{ pid: gatePid }] } = await gate.query<{ pid: number }>(
        "SELECT pg_backend_pid() AS pid");
      await gate.query("SELECT pg_advisory_xact_lock($1::bigint)", [advisoryKey]);

      // The quiz endpoint locks the existing progress row, then pauses in the
      // trigger while holding that row lock. Bulk can update its earlier
      // course, but must wait before reaching the quiz course.
      quizRequest = post(`/courses/${courseIds[1]}/quiz/submit`, learnerCookie,
        { userId: learnerId, answers: [0] }, AbortSignal.timeout(10_000));
      const waitForProgressBlocker = async (blockerPid: number) => {
        const deadline = Date.now() + 5_000;
        while (Date.now() < deadline) {
          const { rows } = await pool.query<{ pid: number }>(
            `SELECT pid FROM pg_stat_activity
             WHERE $1 = ANY(pg_blocking_pids(pid))
               AND query ILIKE '%progress%'
             LIMIT 1`, [blockerPid]);
          if (rows.length) return rows[0].pid;
          await delay(20);
        }
        assert.fail(`Quiz submission did not reach the advisory lock held by backend ${blockerPid}`);
      };
      const quizPid = await waitForProgressBlocker(gatePid);

      bulkRequest = post("/progress/bulk-completion", adminCookie,
        payload(courseIds, {
          userId: learnerId, note: "Disposable prior completion to verify quiz race rollback.",
        }), AbortSignal.timeout(10_000));
      const deadline = Date.now() + 5_000;
      let bulkBlockedOnQuiz = false;
      while (Date.now() < deadline) {
        const { rows } = await pool.query<{ pid: number }>(
          `SELECT pid FROM pg_stat_activity
           WHERE $1 = ANY(pg_blocking_pids(pid))
             AND query ILIKE '%progress%'
           LIMIT 1`, [quizPid]);
        if (rows.length) {
          bulkBlockedOnQuiz = true;
          break;
        }
        await delay(20);
      }
      assert.ok(bulkBlockedOnQuiz,
        "bulk must reach the quiz course lock after performing its earlier write");

      await gate.query("COMMIT");
      const quizResponse = await quizRequest;
      assert.equal(quizResponse.status, 200);
      assert.deepEqual(await quizResponse.json(), {
        score: 100, passed: true, totalQuestions: 1, correctAnswers: 1,
      });

      const failed = await bulkRequest;
      assert.equal(failed.status, 500, "the later course write failure must be a server failure");
      assert.deepEqual(await failed.json(), {
        error: "Bulk completions could not be saved. No changes were saved. Please try again.",
      });

      const records = await db.select().from(progressTable)
        .where(eq(progressTable.userId, learnerId));
      assert.equal(records.length, 2, "the bulk placeholder for its failing course must roll back");
      assert.deepEqual(records.find(record => record.courseId === earlierCourseId), original,
        "the bulk update performed before the lock wait must roll back");
      const quizPass = records.find(record => record.courseId === quizCourseId)!;
      assert.equal(quizPass.status, "completed");
      assert.equal(quizPass.progressPercent, 100);
      assert.equal(quizPass.quizScore, 100);
      assert.ok(quizPass.completedAt, "the committed quiz completion timestamp must remain");
      assert.equal(quizPass.completionSource, null,
        "the later failed bulk request must not replace the quiz completion with a self-declaration");
      assert.deepEqual(await db.select().from(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId)), [],
      "a failed bulk transaction must not leave its declaration audit");
    } finally {
      try {
        await gate.query("ROLLBACK");
      } finally {
        gate.release();
        await Promise.allSettled([quizRequest, bulkRequest].filter(Boolean) as Promise<Response>[]);
        if (triggerCreated) await pool.query(`DROP TRIGGER IF EXISTS "${triggerName}" ON progress`);
        if (functionCreated) await pool.query(`DROP FUNCTION IF EXISTS "${functionName}"()`);
        if (learnerId) {
          await db.delete(bulkCompletionDeclarationsTable)
            .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
          await db.delete(quizzesTable).where(inArray(quizzesTable.courseId, courseIds));
          await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
          await db.delete(usersTable).where(eq(usersTable.id, learnerId));
        }
        if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
      }
    }
  });

test("an external completion committed during a blocked bulk request survives a later write failure",
  { timeout: 20_000 }, async () => {
    let learnerId = 0;
    let courseIds: number[] = [];
    let triggerCreated = false;
    let functionCreated = false;
    let externalRequest: Promise<Response> | undefined;
    let bulkRequest: Promise<Response> | undefined;
    const gate = await pool.connect();
    const injectionId = `${process.pid}_${Date.now()}`;
    const triggerName = `bulk_external_race_${injectionId}`;
    const functionName = `bulk_external_race_fn_${injectionId}`;
    const advisoryKey = `${process.pid * 1_000_000 + Date.now() % 1_000_000}`;
    try {
      const [learner] = await db.insert(usersTable).values({
        name: "Bulk external race disposable learner",
        email: `bulk-external-race-${suffix}@example.test`, role: "trainee",
      }).returning();
      learnerId = learner.id;
      const courses = await db.insert(coursesTable).values(
        ["earlier bulk write", "concurrent external completion", "later failing write"].map(label => ({
          title: `Bulk external race ${label} ${suffix}`, category: "Test", status: "published",
        })),
      ).returning();
      courseIds = courses.map(course => course.id).sort((a, b) => a - b);
      const [earlierCourseId, externalCourseId, failingCourseId] = courseIds;
      const [original] = await db.insert(progressTable).values({
        userId: learnerId, courseId: earlierCourseId, status: "in_progress", progressPercent: 35, quizScore: 27,
      }).returning();
      await db.insert(progressTable).values({
        userId: learnerId, courseId: externalCourseId, status: "in_progress", progressPercent: 20,
        renewalDate: new Date("2027-05-01T00:00:00.000Z"),
      });

      await pool.query(`
        CREATE FUNCTION "${functionName}"() RETURNS trigger
        LANGUAGE plpgsql AS $body$
        BEGIN
          IF NEW.user_id = TG_ARGV[0]::integer
             AND NEW.course_id = TG_ARGV[1]::integer THEN
            PERFORM pg_advisory_xact_lock(TG_ARGV[3]::bigint);
          END IF;
          IF NEW.user_id = TG_ARGV[0]::integer AND NEW.course_id = TG_ARGV[2]::integer THEN
            RAISE EXCEPTION 'Injected later disposable bulk progress failure';
          END IF;
          RETURN NEW;
        END;
        $body$;
      `);
      functionCreated = true;
      await pool.query(`
        CREATE TRIGGER "${triggerName}"
        BEFORE UPDATE ON progress
        FOR EACH ROW EXECUTE FUNCTION "${functionName}"(
          '${learnerId}', '${externalCourseId}', '${failingCourseId}', '${advisoryKey}'
        );
      `);
      triggerCreated = true;

      await gate.query("BEGIN");
      const { rows: [{ pid: gatePid }] } = await gate.query<{ pid: number }>(
        "SELECT pg_backend_pid() AS pid");
      await gate.query("SELECT pg_advisory_xact_lock($1::bigint)", [advisoryKey]);

      externalRequest = post("/progress/external-completion", adminCookie, {
        userId: learnerId, courseId: externalCourseId, completedOn: "2026-10-15",
        renewOn: "2027-10-15", evidence: "Verified provider certificate, concurrent external winner",
      }, AbortSignal.timeout(10_000));
      const waitForProgressBlocker = async (blockerPid: number) => {
        const deadline = Date.now() + 5_000;
        while (Date.now() < deadline) {
          const { rows } = await pool.query<{ pid: number }>(
            `SELECT pid FROM pg_stat_activity
             WHERE $1 = ANY(pg_blocking_pids(pid))
               AND query ILIKE '%progress%'
             LIMIT 1`, [blockerPid]);
          if (rows.length) return rows[0].pid;
          await delay(20);
        }
        assert.fail(`External completion did not reach the advisory lock held by backend ${blockerPid}`);
      };
      const externalPid = await waitForProgressBlocker(gatePid);

      bulkRequest = post("/progress/bulk-completion", adminCookie,
        payload(courseIds, {
          userId: learnerId, note: "Disposable prior completion to verify external race rollback.",
        }), AbortSignal.timeout(10_000));
      const deadline = Date.now() + 5_000;
      let bulkBlockedOnExternal = false;
      while (Date.now() < deadline) {
        const { rows } = await pool.query<{ pid: number }>(
          `SELECT pid FROM pg_stat_activity
           WHERE $1 = ANY(pg_blocking_pids(pid))
             AND query ILIKE '%progress%'
           LIMIT 1`, [externalPid]);
        if (rows.length) {
          bulkBlockedOnExternal = true;
          break;
        }
        await delay(20);
      }
      assert.ok(bulkBlockedOnExternal,
        "bulk must reach the external course lock after performing its earlier write");

      await gate.query("COMMIT");
      const externalResponse = await externalRequest;
      assert.equal(externalResponse.status, 200);

      const failed = await bulkRequest;
      assert.equal(failed.status, 500, "the later course write failure must be a server failure");
      assert.deepEqual(await failed.json(), {
        error: "Bulk completions could not be saved. No changes were saved. Please try again.",
      });

      const records = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
      assert.equal(records.length, 2, "the bulk placeholder for its failing course must roll back");
      assert.deepEqual(records.find(record => record.courseId === earlierCourseId), original,
        "the bulk update performed before the lock wait must roll back");
      const externalCompletion = records.find(record => record.courseId === externalCourseId)!;
      assert.equal(externalCompletion.status, "completed");
      assert.equal(externalCompletion.progressPercent, 100);
      assert.equal(externalCompletion.completedAt?.toISOString(), "2026-10-15T00:00:00.000Z");
      assert.equal(externalCompletion.completionSource, "external");
      assert.equal(externalCompletion.externalEvidence,
        "Verified provider certificate, concurrent external winner");
      assert.equal(externalCompletion.externalRecordedBy, adminId);
      assert.ok(externalCompletion.externalRecordedAt);
      assert.equal(externalCompletion.renewalDate?.toISOString(), "2027-10-15T00:00:00.000Z");
      assert.deepEqual(await db.select().from(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId)), [],
      "a failed bulk transaction must not leave its declaration audit");
    } finally {
      try {
        await gate.query("ROLLBACK");
      } finally {
        gate.release();
        await Promise.allSettled([externalRequest, bulkRequest].filter(Boolean) as Promise<Response>[]);
        if (triggerCreated) await pool.query(`DROP TRIGGER IF EXISTS "${triggerName}" ON progress`);
        if (functionCreated) await pool.query(`DROP FUNCTION IF EXISTS "${functionName}"()`);
        if (learnerId) {
          await db.delete(bulkCompletionDeclarationsTable)
            .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
          await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
          await db.delete(usersTable).where(eq(usersTable.id, learnerId));
        }
        if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
      }
    }
  });

test("an external completion committed during a blocked bulk request survives declaration history failure",
  { timeout: 20_000 }, async () => {
    let learnerId = 0;
    let courseIds: number[] = [];
    let progressTriggerCreated = false;
    let progressFunctionCreated = false;
    let declarationTriggerCreated = false;
    let declarationFunctionCreated = false;
    let externalRequest: Promise<Response> | undefined;
    let bulkRequest: Promise<Response> | undefined;
    const gate = await pool.connect();
    const injectionId = `${process.pid}_${Date.now()}`;
    const progressTriggerName = `bulk_history_race_progress_${injectionId}`;
    const progressFunctionName = `bulk_history_race_progress_fn_${injectionId}`;
    const declarationTriggerName = `bulk_history_race_declaration_${injectionId}`;
    const declarationFunctionName = `bulk_history_race_declaration_fn_${injectionId}`;
    const advisoryKey = `${process.pid * 1_000_000 + Date.now() % 1_000_000}`;
    try {
      const [learner] = await db.insert(usersTable).values({
        name: "Bulk declaration failure race disposable learner",
        email: `bulk-declaration-failure-race-${suffix}@example.test`, role: "trainee",
      }).returning();
      learnerId = learner.id;
      const courses = await db.insert(coursesTable).values(
        ["earlier bulk write", "concurrent external completion", "later bulk write"].map(label => ({
          title: `Bulk declaration failure race ${label} ${suffix}`, category: "Test", status: "published",
        })),
      ).returning();
      courseIds = courses.map(course => course.id).sort((a, b) => a - b);
      const [earlierCourseId, externalCourseId] = courseIds;
      const [original] = await db.insert(progressTable).values({
        userId: learnerId, courseId: earlierCourseId, status: "in_progress", progressPercent: 35, quizScore: 27,
      }).returning();
      await db.insert(progressTable).values({
        userId: learnerId, courseId: externalCourseId, status: "in_progress", progressPercent: 20,
        renewalDate: new Date("2027-05-01T00:00:00.000Z"),
      });

      await pool.query(`
        CREATE FUNCTION "${progressFunctionName}"() RETURNS trigger
        LANGUAGE plpgsql AS $body$
        BEGIN
          IF NEW.user_id = TG_ARGV[0]::integer AND NEW.course_id = TG_ARGV[1]::integer THEN
            PERFORM pg_advisory_xact_lock(TG_ARGV[2]::bigint);
          END IF;
          RETURN NEW;
        END;
        $body$;
      `);
      progressFunctionCreated = true;
      await pool.query(`
        CREATE TRIGGER "${progressTriggerName}"
        BEFORE UPDATE ON progress
        FOR EACH ROW EXECUTE FUNCTION "${progressFunctionName}"(
          '${learnerId}', '${externalCourseId}', '${advisoryKey}'
        );
      `);
      progressTriggerCreated = true;

      await pool.query(`
        CREATE FUNCTION "${declarationFunctionName}"() RETURNS trigger
        LANGUAGE plpgsql AS $body$
        BEGIN
          IF NEW.user_id = TG_ARGV[0]::integer THEN
            RAISE EXCEPTION 'Injected disposable declaration history failure';
          END IF;
          RETURN NEW;
        END;
        $body$;
      `);
      declarationFunctionCreated = true;
      await pool.query(`
        CREATE TRIGGER "${declarationTriggerName}"
        BEFORE INSERT ON bulk_completion_declarations
        FOR EACH ROW EXECUTE FUNCTION "${declarationFunctionName}"('${learnerId}');
      `);
      declarationTriggerCreated = true;

      await gate.query("BEGIN");
      const { rows: [{ pid: gatePid }] } = await gate.query<{ pid: number }>(
        "SELECT pg_backend_pid() AS pid");
      await gate.query("SELECT pg_advisory_xact_lock($1::bigint)", [advisoryKey]);
      externalRequest = post("/progress/external-completion", adminCookie, {
        userId: learnerId, courseId: externalCourseId, completedOn: "2026-10-15",
        renewOn: "2027-10-15", evidence: "Verified provider certificate, committed before audit failure",
      }, AbortSignal.timeout(10_000));

      const waitForProgressBlocker = async (blockerPid: number) => {
        const deadline = Date.now() + 5_000;
        while (Date.now() < deadline) {
          const { rows } = await pool.query<{ pid: number }>(
            `SELECT pid FROM pg_stat_activity
             WHERE $1 = ANY(pg_blocking_pids(pid))
               AND query ILIKE '%progress%'
             LIMIT 1`, [blockerPid]);
          if (rows.length) return rows[0].pid;
          await delay(20);
        }
        assert.fail(`External completion did not reach the advisory lock held by backend ${blockerPid}`);
      };
      const externalPid = await waitForProgressBlocker(gatePid);

      bulkRequest = post("/progress/bulk-completion", adminCookie,
        payload(courseIds, {
          userId: learnerId, note: "Disposable prior completion to verify history-failure rollback.",
        }), AbortSignal.timeout(10_000));
      const deadline = Date.now() + 5_000;
      let bulkBlockedOnExternal = false;
      while (Date.now() < deadline) {
        const { rows } = await pool.query<{ pid: number }>(
          `SELECT pid FROM pg_stat_activity
           WHERE $1 = ANY(pg_blocking_pids(pid))
             AND query ILIKE '%progress%'
           LIMIT 1`, [externalPid]);
        if (rows.length) {
          bulkBlockedOnExternal = true;
          break;
        }
        await delay(20);
      }
      assert.ok(bulkBlockedOnExternal,
        "bulk must wait on the external completion after writing its earlier course");

      await gate.query("COMMIT");
      const externalResponse = await externalRequest;
      assert.equal(externalResponse.status, 200);
      const committedRecords = await db.select().from(progressTable)
        .where(eq(progressTable.userId, learnerId));
      const providerCompletion = committedRecords.find(record => record.courseId === externalCourseId);
      assert.ok(providerCompletion, "the provider completion must commit before history insertion");

      const failed = await bulkRequest;
      assert.equal(failed.status, 500, "the declaration history failure must be a server failure");
      assert.deepEqual(await failed.json(), {
        error: "Bulk completions could not be saved. No changes were saved. Please try again.",
      });

      const records = await db.select().from(progressTable).where(eq(progressTable.userId, learnerId));
      assert.equal(records.length, 2, "the later bulk progress placeholder must roll back");
      assert.deepEqual(records.find(record => record.courseId === courseIds[0]), original,
        "the earlier bulk progress update must roll back");
      assert.deepEqual(records.find(record => record.courseId === externalCourseId), providerCompletion,
        "provider evidence, completion details and renewal fields must remain unchanged");
      assert.equal(providerCompletion.completionSource, "external");
      assert.equal(providerCompletion.externalEvidence,
        "Verified provider certificate, committed before audit failure");
      assert.equal(providerCompletion.renewalDate?.toISOString(), "2027-10-15T00:00:00.000Z");
      assert.deepEqual(await db.select().from(bulkCompletionDeclarationsTable)
        .where(eq(bulkCompletionDeclarationsTable.userId, learnerId)), [],
      "a failed declaration history insert must not leave an audit row");
    } finally {
      try {
        await gate.query("ROLLBACK");
      } finally {
        gate.release();
        await Promise.allSettled([externalRequest, bulkRequest].filter(Boolean) as Promise<Response>[]);
        if (progressTriggerCreated) {
          await pool.query(`DROP TRIGGER IF EXISTS "${progressTriggerName}" ON progress`);
        }
        if (progressFunctionCreated) await pool.query(`DROP FUNCTION IF EXISTS "${progressFunctionName}"()`);
        if (declarationTriggerCreated) {
          await pool.query(`DROP TRIGGER IF EXISTS "${declarationTriggerName}" ON bulk_completion_declarations`);
        }
        if (declarationFunctionCreated) {
          await pool.query(`DROP FUNCTION IF EXISTS "${declarationFunctionName}"()`);
        }
        if (learnerId) {
          await db.delete(bulkCompletionDeclarationsTable)
            .where(eq(bulkCompletionDeclarationsTable.userId, learnerId));
          await db.delete(progressTable).where(eq(progressTable.userId, learnerId));
          await db.delete(usersTable).where(eq(usersTable.id, learnerId));
        }
        if (courseIds.length) await db.delete(coursesTable).where(inArray(coursesTable.id, courseIds));
      }
    }
  });
