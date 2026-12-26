import { db, coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { and, eq, isNull, sql } from "drizzle-orm";
import { logger } from "../logger";
import { correctTrainingValue } from "./reference-corrections";

/**
 * Content-only refresh after seeders. All predicates compare the exact content
 * read, so a concurrent admin save is skipped rather than overwritten.
 * Status, mapping attestations and learner/competency records are never written.
 */
export async function refreshReferenceCorrections(courseIds?: number[]) {
  const courses = await db.select().from(coursesTable).where(isNull(coursesTable.clientId));
  const changedCourses = new Set<number>();
  let lessonsChanged = 0;
  let quizzesChanged = 0;
  let conflicts = 0;
  for (const course of courses) {
    if (courseIds && !courseIds.includes(course.id)) continue;
    const lessons = await db.select().from(lessonsTable).where(eq(lessonsTable.courseId, course.id));
    for (const lesson of lessons) {
      const subject = `${course.title} / ${lesson.title}`;
      const patch = {
        content: correctTrainingValue(lesson.content, subject) as string | null,
        workbook: correctTrainingValue(lesson.workbook, subject) as string | null,
        lessonQuestions: correctTrainingValue(lesson.lessonQuestions, subject),
      };
      if (patch.content === lesson.content && patch.workbook === lesson.workbook
        && JSON.stringify(patch.lessonQuestions) === JSON.stringify(lesson.lessonQuestions)) continue;
      const updated = await db.update(lessonsTable).set(patch).where(and(
        eq(lessonsTable.id, lesson.id),
        sql`${lessonsTable.content} IS NOT DISTINCT FROM ${lesson.content}`,
        sql`${lessonsTable.workbook} IS NOT DISTINCT FROM ${lesson.workbook}`,
        sql`${lessonsTable.lessonQuestions} IS NOT DISTINCT FROM ${JSON.stringify(lesson.lessonQuestions)}::jsonb`,
      )).returning({ id: lessonsTable.id });
      if (updated.length) { lessonsChanged++; changedCourses.add(course.id); } else conflicts++;
    }
    const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.courseId, course.id));
    if (!quiz) continue;
    const questions = correctTrainingValue(quiz.questions, course.title);
    if (JSON.stringify(questions) === JSON.stringify(quiz.questions)) continue;
    const updated = await db.update(quizzesTable).set({ questions }).where(and(
      eq(quizzesTable.id, quiz.id),
      sql`${quizzesTable.questions} = ${JSON.stringify(quiz.questions)}::jsonb`,
    )).returning({ id: quizzesTable.id });
    if (updated.length) { quizzesChanged++; changedCourses.add(course.id); } else conflicts++;
  }
  const result = { coursesScanned: courses.filter(c => !courseIds || courseIds.includes(c.id)).length,
    coursesChanged: changedCourses.size, lessonsChanged, quizzesChanged, conflicts };
  logger.info(result, "Applied verified training reference corrections; this is not curriculum approval");
  return result;
}
