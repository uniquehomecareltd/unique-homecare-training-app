import { createHash } from "node:crypto";
import { db, lessonsTable, progressTable, type Lesson, type Progress } from "@workspace/db";
import { eq } from "drizzle-orm";

/** Keep a pass tied to the actual guide, workbook and question content, not to a visit/close event. */
export function lessonCheckRevision(lesson: Pick<Lesson, "content" | "workbook" | "lessonQuestions">) {
  return createHash("sha256").update(JSON.stringify({
    content: lesson.content, workbook: lesson.workbook, questions: lesson.lessonQuestions,
  })).digest("hex");
}
export function lessonCheckIsCurrent(progress: Pick<Progress, "status" | "completedLessonChecks"> | undefined, lesson: Pick<Lesson, "id" | "content" | "workbook" | "lessonQuestions">) {
  // Existing final-assessment completions remain historical achievements; never erase them in an upgrade.
  return progress?.status === "completed" ||
    progress?.completedLessonChecks?.[String(lesson.id)] === lessonCheckRevision(lesson);
}
export async function recordLessonPass(progressId: number, lesson: Lesson) {
  await db.transaction(async tx => {
    const [progress] = await tx.select().from(progressTable).where(eq(progressTable.id, progressId)).for("update");
    if (!progress || progress.courseId !== lesson.courseId) throw new Error("Lesson progress no longer exists");
    const completedLessonChecks = { ...(progress.completedLessonChecks ?? {}), [String(lesson.id)]: lessonCheckRevision(lesson) };
    const lessons = await tx.select().from(lessonsTable).where(eq(lessonsTable.courseId, lesson.courseId));
    const passed = lessons.filter(l => completedLessonChecks[String(l.id)] === lessonCheckRevision(l)).length;
    const percent = Math.min(99, Math.round(passed / Math.max(1, lessons.length) * 100));
    await tx.update(progressTable).set({
      completedLessonChecks, lastLessonId: lesson.id,
      progressPercent: progress.status === "completed" ? 100 : Math.max(progress.progressPercent, percent),
      status: progress.status === "completed" ? "completed" : "in_progress", updatedAt: new Date(),
    }).where(eq(progressTable.id, progressId));
  });
}
