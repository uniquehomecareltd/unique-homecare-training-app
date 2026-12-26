import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import bcrypt from "bcryptjs";
import { db, pool, coursesTable, lessonsTable, quizzesTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import app from "../src/app";
import { seedOneCourse } from "../src/lib/seed-communication-dementia";
import {
  practiceWorkbookCandidates,
  refreshPracticeWorkbooks,
} from "../src/lib/refresh-practice-workbooks";

// Use a separate global course with an exact catalogue title. Never modify a
// real seeded lesson: only the rows created here are inspected and cleaned up.
const courseTitle = "Food Hygiene Level 2 — Homecare";
const lessonTitle = "Food Safety Law & CQC Regulations";
const candidate = practiceWorkbookCandidates().byTitle
  .get(`${courseTitle}\0${lessonTitle}`)?.[0];
assert.ok(candidate, "The seeded food hygiene workbook must have a refresh candidate");

let courseId = 0;
let adminId = 0;
let server: Server;
let baseUrl: string;
let adminCookie: string;
const lessonIds: number[] = [];

async function createLesson(workbook: string): Promise<number> {
  const [lesson] = await db.insert(lessonsTable).values({
    courseId, title: lessonTitle, workbook,
  }).returning({ id: lessonsTable.id });
  assert.ok(lesson);
  lessonIds.push(lesson.id);
  return lesson.id;
}

async function workbookOf(id: number): Promise<string | null> {
  const [lesson] = await db.select({ workbook: lessonsTable.workbook })
    .from(lessonsTable).where(eq(lessonsTable.id, id));
  assert.ok(lesson);
  return lesson.workbook;
}

async function rowVersion(id: number): Promise<string> {
  const result = await pool.query("SELECT xmin::text AS version FROM lessons WHERE id = $1", [id]);
  assert.equal(result.rowCount, 1);
  return result.rows[0].version as string;
}

before(async () => {
  const [course] = await db.insert(coursesTable).values({
    title: courseTitle,
    category: "Test",
    status: "draft",
    seedKey: `practice-refresh-test-${process.pid}-${Date.now()}`,
  }).returning({ id: coursesTable.id });
  assert.ok(course);
  courseId = course.id;
  const [admin] = await db.insert(usersTable).values({
    name: "Workbook editor test admin",
    email: `workbook-editor-${process.pid}-${Date.now()}@example.test`,
    role: "admin",
    pinHash: await bcrypt.hash("721846", 4),
  }).returning({ id: usersTable.id });
  adminId = admin.id;
  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-proto": "https" },
    body: JSON.stringify({ userId: adminId, pin: "721846" }),
  });
  assert.equal(login.status, 200);
  adminCookie = login.headers.get("set-cookie")!.split(";", 1)[0];
});

after(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  for (const id of lessonIds) {
    await db.delete(lessonsTable).where(eq(lessonsTable.id, id));
  }
  if (courseId) await db.delete(coursesTable).where(eq(coursesTable.id, courseId));
  if (adminId) await db.delete(usersTable).where(eq(usersTable.id, adminId));
  await pool.end();
});

test("admin PATCH saves a global workbook and refresh preserves it while upgrading untouched seed once", async () => {
  const editedId = await createLesson(candidate.original);
  const untouchedId = await createLesson(candidate.original);
  const adminText = `${candidate.original}\n\nAdmin note: use the local food safety policy.`;

  const saved = await fetch(`${baseUrl}/api/lessons/${editedId}`, {
    method: "PATCH",
    headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ workbook: adminText, expectedWorkbook: candidate.original }),
  });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json() as { workbook: string }).workbook, adminText);
  assert.equal(await workbookOf(editedId), adminText);
  const editedVersion = await rowVersion(editedId);
  const untouchedVersion = await rowVersion(untouchedId);

  await refreshPracticeWorkbooks();
  assert.equal(await workbookOf(editedId), adminText);
  assert.equal(await rowVersion(editedId), editedVersion);
  assert.equal(await workbookOf(untouchedId), candidate.replacement);
  const upgradedVersion = await rowVersion(untouchedId);
  assert.notEqual(upgradedVersion, untouchedVersion, "The untouched seed must actually be updated");

  await refreshPracticeWorkbooks();
  assert.equal(await workbookOf(editedId), adminText);
  assert.equal(await workbookOf(untouchedId), candidate.replacement);
  assert.equal(await rowVersion(editedId), editedVersion);
  assert.equal(await rowVersion(untouchedId), upgradedVersion, "A later refresh must not rewrite the upgraded row");
});

test("simultaneous workbook saves cannot overwrite a newer edit", async () => {
  const id = await createLesson("Opened text");
  const patch = (workbook: string, expectedWorkbook: string | null) =>
    fetch(`${baseUrl}/api/lessons/${id}`, {
      method: "PATCH",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({ workbook, expectedWorkbook }),
    });

  const [first, second] = await Promise.all([
    patch("Admin A's draft", "Opened text"),
    patch("Admin B's draft", "Opened text"),
  ]);
  assert.deepEqual([first.status, second.status].sort(), [200, 409]);
  const winner = first.status === 200 ? "Admin A's draft" : "Admin B's draft";
  assert.equal(await workbookOf(id), winner);
  assert.match((await (first.status === 409 ? first : second).json() as { error: string }).error, /reload/i);

  const missingPrecondition = await fetch(`${baseUrl}/api/lessons/${id}`, {
    method: "PATCH",
    headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ workbook: "Unconditional overwrite" }),
  });
  assert.equal(missingPrecondition.status, 400);
  assert.equal(await workbookOf(id), winner);

  const reloaded = await patch("After reload", winner);
  assert.equal(reloaded.status, 200);
  assert.equal(await workbookOf(id), "After reload");

  const [blank] = await db.insert(lessonsTable).values({ courseId, title: "Blank workbook" })
    .returning({ id: lessonsTable.id });
  lessonIds.push(blank.id);
  assert.equal((await patch("Ignored", null)).status, 409); // null must not match a non-null workbook
  const fromNull = await fetch(`${baseUrl}/api/lessons/${blank.id}`, {
    method: "PATCH",
    headers: { cookie: adminCookie, "content-type": "application/json" },
    body: JSON.stringify({ workbook: "First workbook", expectedWorkbook: null }),
  });
  assert.equal(fromNull.status, 200);
  assert.equal(await workbookOf(blank.id), "First workbook");
});

test("startup rich seeder leaves cleared and shortened workbooks, and other edited lessons, intact", async () => {
  const title = `Workbook seed regression ${process.pid}-${Date.now()}`;
  const [course] = await db.insert(coursesTable).values({
    title, category: "Test", status: "draft",
  }).returning({ id: coursesTable.id });
  const questions = [{ question: "What next?", options: ["Ask", "Wait"], correctIndex: 0, explanation: "Ask" }];
  const rows = await db.insert(lessonsTable).values([
    { courseId: course.id, title: "First", orderIndex: 0, workbook: "Seed first workbook", lessonQuestions: questions, content: "Seed content" },
    { courseId: course.id, title: "Second", orderIndex: 1, workbook: "Seed second workbook", lessonQuestions: questions, content: "Seed content" },
  ]).returning({ id: lessonsTable.id });
  try {
    for (const workbook of ["", "Short note"]) {
      for (const [index, row] of rows.entries()) {
        const text = index === 0 ? workbook : "Another admin's custom workbook";
        const response = await fetch(`${baseUrl}/api/lessons/${row.id}`, {
          method: "PATCH",
          headers: { cookie: adminCookie, "content-type": "application/json" },
          body: JSON.stringify({
            workbook: text,
            expectedWorkbook: workbook === "" ? (index === 0 ? "Seed first workbook" : "Seed second workbook")
              : index === 0 ? "" : "Another admin's custom workbook",
          }),
        });
        assert.equal(response.status, 200);
      }
      await seedOneCourse(title, {
        First: { content: "New seed content", workbook: "New seed first workbook", lessonQuestions: questions },
        Second: { content: "New seed content", workbook: "New seed second workbook", lessonQuestions: questions },
      }, [], "Test assessment");
      assert.equal(await workbookOf(rows[0].id), workbook);
      assert.equal(await workbookOf(rows[1].id), "Another admin's custom workbook");
    }
  } finally {
    await db.delete(quizzesTable).where(eq(quizzesTable.courseId, course.id));
    for (const row of rows) await db.delete(lessonsTable).where(eq(lessonsTable.id, row.id));
    await db.delete(coursesTable).where(eq(coursesTable.id, course.id));
  }
});

test("does not overwrite a workbook edited after the refresh reads it but before its conditional update", async () => {
  const id = await createLesson(candidate.original);
  const concurrentEdit = `${candidate.original}\n\nAdmin note: changed during refresh.`;
  const client = await pool.connect();
  let refresh: Promise<void> | undefined;
  let transactionOpen = false;
  try {
    await client.query("BEGIN");
    transactionOpen = true;
    // A row lock lets the refresh read the old text, then holds its UPDATE
    // until the administrator's edit has committed.
    const lock = await client.query("SELECT pg_backend_pid() AS pid FROM lessons WHERE id = $1 FOR UPDATE", [id]);
    const lockerPid = lock.rows[0]?.pid as number;
    assert.ok(lockerPid);
    refresh = refreshPracticeWorkbooks();

    let waiting = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      const result = await pool.query(
        `SELECT 1 FROM pg_stat_activity
         WHERE cardinality(pg_blocking_pids(pid)) > 0
           AND $1 = ANY(pg_blocking_pids(pid))
           AND query ILIKE 'update "lessons" set "workbook"%'
         LIMIT 1`,
        [lockerPid],
      );
      if (result.rowCount) {
        waiting = true;
        break;
      }
      await delay(50);
    }
    assert.ok(waiting, "Refresh must reach its blocked conditional workbook update");
    await client.query("UPDATE lessons SET workbook = $1 WHERE id = $2", [concurrentEdit, id]);
    await client.query("COMMIT");
    transactionOpen = false;
    await refresh;
    assert.equal(await workbookOf(id), concurrentEdit);
  } finally {
    if (transactionOpen) await client.query("ROLLBACK");
    if (refresh) await refresh;
    client.release();
  }
});