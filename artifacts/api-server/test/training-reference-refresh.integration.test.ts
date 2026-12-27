import assert from "node:assert/strict";
import { test } from "node:test";
import { db, pool, coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { eq, inArray, sql } from "drizzle-orm";
import { refreshReferenceCorrections } from "../src/lib/curriculum/refresh-reference-corrections";

test("content refresh is idempotent and preserves publication state and learner records", async () => {
  const ids: number[] = [];
  const recordHash = async () => {
    const result = await db.execute(sql`SELECT md5(coalesce(string_agg(row_to_json(p)::text, '|' ORDER BY id), '')) AS hash FROM progress p`);
    return result.rows[0].hash;
  };
  try {
    const before = await recordHash();
    const rows = await db.insert(coursesTable).values([
      { title: "Reference refresh disposable pressure care", category: "Test", status: "draft" },
      { title: "Reference refresh disposable first aid", category: "Test", status: "published" },
    ]).returning();
    ids.push(...rows.map(r => r.id));
    const questions = [{ question: "Which source? NICE NG89", options: ["A", "B"], correctIndex: 1 }];
    const [lesson] = await db.insert(lessonsTable).values({
      courseId: ids[0], title: "Pressure care", content: "Admin custom text. NICE NG89.", workbook: null, lessonQuestions: questions,
    }).returning();
    await db.insert(quizzesTable).values({ courseId: ids[1], questions: [{
      questionText: "What next?", options: ["Start after checking breathing", "Call 999 immediately"],
      correctAnswer: 1,
      explanation: "Only after confirming unresponsiveness and absent normal breathing should you call 999 and begin CPR.",
    }] });
    const result = await refreshReferenceCorrections(ids);
    assert.equal(result.coursesChanged, 2);
    assert.equal(result.lessonsChanged, 1);
    assert.equal(result.quizzesChanged, 1);
    const [updated] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, lesson.id));
    assert.equal(updated.content, "Admin custom text. NICE CG179.");
    assert.equal(updated.workbook, null);
    assert.deepEqual((updated.lessonQuestions as typeof questions)[0].options, ["A", "B"]);
    assert.equal((updated.lessonQuestions as typeof questions)[0].correctIndex, 1);
    const courses = await db.select().from(coursesTable).where(inArray(coursesTable.id, ids));
    assert.equal(courses.find(c => c.id === ids[0])?.status, "draft");
    assert.equal(courses.find(c => c.id === ids[1])?.status, "published");
    assert.equal((await refreshReferenceCorrections(ids)).coursesChanged, 0);
    assert.equal(await recordHash(), before);
  } finally {
    if (ids.length) {
      await db.delete(quizzesTable).where(inArray(quizzesTable.courseId, ids));
      await db.delete(lessonsTable).where(inArray(lessonsTable.courseId, ids));
      await db.delete(coursesTable).where(inArray(coursesTable.id, ids));
    }
    await pool.end();
  }
});
