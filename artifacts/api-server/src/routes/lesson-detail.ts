import { Router } from "express";
import { db } from "@workspace/db";
import { lessonsTable, progressTable, coursesTable } from "@workspace/db";
import { and, eq, isNull, sql } from "drizzle-orm";
import {
  GetLessonParams,
  UpdateLessonParams,
  UpdateLessonBody,
  DeleteLessonParams,
  SubmitLessonQuizParams,
  SubmitLessonQuizBody,
  CompleteLessonWorkbookParams,
  CompleteLessonWorkbookBody,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { canAccessCourse } from "../lib/course-access";
import { workbookIsCurrent, workbookRevision } from "../lib/workbook-revision";
import { lessonCheckIsCurrent, recordLessonPass } from "../lib/lesson-completion";

const router = Router();

interface StoredLessonQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

router.get("/:id", requireAuth, async (req, res) => {
  const params = GetLessonParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [lesson] = await db
    .select()
    .from(lessonsTable)
    .where(eq(lessonsTable.id, params.data.id));
  if (!lesson) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }
  {
    const [course] = await db
      .select()
      .from(coursesTable)
      .where(eq(coursesTable.id, lesson.courseId));
    if (!(await canAccessCourse(req, course))) {
      res.status(404).json({ error: "Lesson not found" });
      return;
    }
  }
  const publicQuestions = Array.isArray(lesson.lessonQuestions)
    ? (lesson.lessonQuestions as StoredLessonQuestion[]).map(
        ({ correctIndex: _ci, explanation: _ex, ...rest }) => rest
      )
    : null;
  const [progress] = await db.select()
    .from(progressTable)
    .where(and(eq(progressTable.courseId, lesson.courseId), eq(progressTable.userId, req.session.userId!)));
  res.json({
    ...lesson,
    lessonQuestions: publicQuestions,
    workbookRevision: workbookRevision(lesson.workbook),
    workbookCompleted: workbookIsCurrent(progress?.completedWorkbookLessons ?? null, lesson.id, lesson.workbook),
    knowledgeCheckCompleted: lessonCheckIsCurrent(progress, lesson),
  });
});

router.post("/:id/workbook-complete", requireAuth, async (req, res) => {
  const params = CompleteLessonWorkbookParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const body = CompleteLessonWorkbookBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [lesson] = await db
    .select()
    .from(lessonsTable)
    .where(eq(lessonsTable.id, params.data.id));
  if (!lesson) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }

  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, lesson.courseId));
  if (!(await canAccessCourse(req, course))) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }

  const [progress] = await db
    .select()
    .from(progressTable)
    .where(eq(progressTable.id, body.data.progressId));
  if (!progress) {
    res.status(404).json({ error: "Progress record not found" });
    return;
  }

  if (progress.courseId !== lesson.courseId) {
    res.status(403).json({ error: "Progress record does not belong to this lesson's course" });
    return;
  }

  if (progress.userId !== req.session.userId) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  if (body.data.workbookRevision !== workbookRevision(lesson.workbook)) {
    res.status(409).json({ error: "Workbook has changed. Reopen the lesson and review the latest workbook before submitting." });
    return;
  }

  const [updated] = await db.update(progressTable)
    .set({
      completedWorkbookLessons: sql`(CASE WHEN jsonb_typeof(${progressTable.completedWorkbookLessons}) = 'object' THEN ${progressTable.completedWorkbookLessons} ELSE '{}'::jsonb END) || jsonb_build_object(${String(lesson.id)}::text, ${body.data.workbookRevision}::text)`,
      updatedAt: new Date(),
    })
    .where(and(
      eq(progressTable.id, progress.id),
      // Guard against an edit between reading the lesson and saving completion.
      sql`EXISTS (SELECT 1 FROM lessons WHERE id = ${lesson.id} AND md5(COALESCE(workbook, '')) = ${body.data.workbookRevision})`,
    ))
    .returning({ id: progressTable.id });
  if (!updated) {
    res.status(409).json({ error: "Workbook has changed. Reopen the lesson and review the latest workbook before submitting." });
    return;
  }
  if (!Array.isArray(lesson.lessonQuestions) || lesson.lessonQuestions.length === 0) {
    await recordLessonPass(body.data.progressId, lesson);
  }
  res.status(204).send();
});

router.post("/:id/submit", requireAuth, async (req, res) => {
  const params = SubmitLessonQuizParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const body = SubmitLessonQuizBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [lesson] = await db
    .select()
    .from(lessonsTable)
    .where(eq(lessonsTable.id, params.data.id));
  if (!lesson) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, lesson.courseId));
  if (!(await canAccessCourse(req, course))) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }

  if (body.data.progressId != null) {
    const [progress] = await db
      .select()
      .from(progressTable)
      .where(eq(progressTable.id, body.data.progressId));
    if (!progress) {
      res.status(404).json({ error: "Progress record not found" });
      return;
    }
    if (progress.courseId !== lesson.courseId) {
      res.status(403).json({ error: "Progress record does not belong to this lesson's course" });
      return;
    }
    if (progress.userId !== req.session.userId) {
      res.status(403).json({ error: "Access denied" });
      return;
    }
    const hasWorkbook = typeof lesson.workbook === "string" && lesson.workbook.trim().length > 0;
    if (hasWorkbook) {
      if (!workbookIsCurrent(progress.completedWorkbookLessons, params.data.id, lesson.workbook)) {
        res.status(403).json({ error: "Workbook must be completed for its latest revision before submitting the knowledge check" });
        return;
      }
    }
  } else if (typeof lesson.workbook === "string" && lesson.workbook.trim().length > 0) {
    res.status(403).json({ error: "Workbook must be completed for its latest revision before submitting the knowledge check" });
    return;
  }

  const questions = Array.isArray(lesson.lessonQuestions)
    ? (lesson.lessonQuestions as StoredLessonQuestion[])
    : [];

  const total = questions.length;
  if (body.data.answers.length !== total || body.data.answers.some((answer, index) =>
    !Number.isInteger(answer) || answer < 0 || answer >= questions[index].options.length)) {
    res.status(400).json({ error: "Answer every lesson question with one valid option." }); return;
  }
  const correct = questions.map((q, i) => body.data.answers[i] === q.correctIndex);
  const score = correct.filter(Boolean).length;
  const allCorrect = score === total && total > 0;
  const explanations = questions.map((q) => q.explanation ?? "");
  if (allCorrect && body.data.progressId != null) await recordLessonPass(body.data.progressId, lesson);

  res.json({ allCorrect, score, total, correct, explanations, completedAt: null, renewalDate: null });
});

router.patch("/:id", requireAdmin, async (req, res) => {
  const params = UpdateLessonParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const body = UpdateLessonBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { expectedWorkbook, ...changes } = body.data;
  if (Object.keys(changes).length === 0) {
    res.status(400).json({ error: "No lesson changes supplied" });
    return;
  }
  if (changes.workbook !== undefined && !Object.prototype.hasOwnProperty.call(body.data, "expectedWorkbook")) {
    res.status(400).json({ error: "expectedWorkbook is required when changing a workbook" });
    return;
  }
  const [updated] = await db
    .update(lessonsTable)
    .set(changes)
    .where(and(
      eq(lessonsTable.id, params.data.id),
      changes.workbook === undefined
        ? undefined
        : expectedWorkbook === null
          ? isNull(lessonsTable.workbook)
          : eq(lessonsTable.workbook, expectedWorkbook!),
    ))
    .returning();
  if (!updated) {
    const [existing] = await db.select({ id: lessonsTable.id })
      .from(lessonsTable).where(eq(lessonsTable.id, params.data.id));
    res.status(existing ? 409 : 404).json({
      error: existing ? "Workbook changed since it was opened. Reload before saving." : "Lesson not found",
    });
    return;
  }
  res.json(updated);
});

router.delete("/:id", requireAdmin, async (req, res) => {
  const params = DeleteLessonParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(lessonsTable).where(eq(lessonsTable.id, params.data.id));
  res.status(204).send();
});

export default router;
