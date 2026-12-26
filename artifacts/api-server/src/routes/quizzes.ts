import { Router } from "express";
import { db } from "@workspace/db";
import { quizzesTable, progressTable, coursesTable, quizRetakeFlagsTable } from "@workspace/db";
import { and, eq, isNull } from "drizzle-orm";
import {
  GetCourseQuizParams,
  CreateQuizParams,
  CreateQuizBody,
  SubmitQuizParams,
  SubmitQuizBody,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { canAccessCourse } from "../lib/course-access";
import { ensureRetakeFlagTables } from "../lib/quiz-catalogue-integrity";
import { addMonths } from "../lib/governance-schema";

const router = Router({ mergeParams: true });

router.get("/quiz", requireAuth, async (req, res) => {
  const params = GetCourseQuizParams.safeParse({ courseId: Number((req.params as Record<string, string>).courseId) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid courseId" });
    return;
  }
  {
    const [course] = await db
      .select()
      .from(coursesTable)
      .where(eq(coursesTable.id, params.data.courseId));
    if (!(await canAccessCourse(req, course))) {
      res.status(404).json({ error: "Quiz not found" });
      return;
    }
    if (course?.deliveryMode === "external") {
      res.status(404).json({ error: "External training has no local quiz" }); return;
    }
  }
  const [quiz] = await db
    .select()
    .from(quizzesTable)
    .where(eq(quizzesTable.courseId, params.data.courseId));
  if (!quiz) {
    res.status(404).json({ error: "Quiz not found" });
    return;
  }
  const questions = (quiz.questions as Array<Record<string, unknown>>).map(
    ({ correctAnswer: _stripped, ...rest }) => rest
  );
  res.json({ ...quiz, questions });
});

router.post("/quiz", requireAdmin, async (req, res) => {
  const params = CreateQuizParams.safeParse({ courseId: Number((req.params as Record<string, string>).courseId) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid courseId" });
    return;
  }
  const body = CreateQuizBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, params.data.courseId));
  if (!course || course.deliveryMode === "external") {
    res.status(400).json({ error: "A local assessment cannot be created for an external delivery route." }); return;
  }
  const existing = await db
    .select()
    .from(quizzesTable)
    .where(eq(quizzesTable.courseId, params.data.courseId));

  let quiz;
  if (existing.length > 0) {
    [quiz] = await db
      .update(quizzesTable)
      .set({ passingScore: body.data.passingScore, questions: body.data.questions })
      .where(eq(quizzesTable.courseId, params.data.courseId))
      .returning();
  } else {
    [quiz] = await db
      .insert(quizzesTable)
      .values({ courseId: params.data.courseId, ...body.data })
      .returning();
  }
  res.status(201).json(quiz);
});

router.post("/quiz/submit", requireAuth, async (req, res) => {
  const params = SubmitQuizParams.safeParse({ courseId: Number((req.params as Record<string, string>).courseId) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid courseId" });
    return;
  }
  const body = SubmitQuizBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  if (body.data.userId !== undefined && body.data.userId !== req.session.userId) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  const [course] = await db.select().from(coursesTable)
    .where(eq(coursesTable.id, params.data.courseId));
  if (!(await canAccessCourse(req, course))) {
    res.status(404).json({ error: "Quiz not found" });
    return;
  }
  if (course?.deliveryMode === "external") {
    res.status(403).json({ error: "This training is delivered externally. A local quiz cannot certify its completion." }); return;
  }

  const [quiz] = await db
    .select()
    .from(quizzesTable)
    .where(eq(quizzesTable.courseId, params.data.courseId));
  if (!quiz) {
    res.status(404).json({ error: "Quiz not found" });
    return;
  }

  const questions = quiz.questions as Array<{
    correctAnswer: number;
    options: unknown[];
  }>;
  const answers = body.data.answers;

  if (answers.length !== questions.length) {
    res.status(400).json({
      error: `All ${questions.length} questions must be answered`,
    });
    return;
  }

  const invalidAnswerIndex = answers.findIndex((answer, questionIndex) => {
    const question = questions[questionIndex];
    return (
      !question ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      !Array.isArray(question.options) ||
      answer >= question.options.length
    );
  });

  if (invalidAnswerIndex !== -1) {
    res.status(400).json({
      error: `Invalid answer for question ${invalidAnswerIndex + 1}`,
    });
    return;
  }

  let correct = 0;
  answers.forEach((ans, idx) => {
    if (questions[idx] && ans === questions[idx].correctAnswer) correct++;
  });
  const total = questions.length;
  const score = total > 0 ? Math.round((correct / total) * 100) : 0;
  const passed = score >= quiz.passingScore;

  const effectiveUserId = body.data.userId ?? req.session.userId!;
  const existing = await db
    .select()
    .from(progressTable)
    .where(eq(progressTable.userId, effectiveUserId));
  const userCourseProgress = existing.find(p => p.courseId === params.data.courseId);

  const now = new Date();
  const [courseMeta] = await db
    .select({ renewalMonths: coursesTable.renewalMonths })
    .from(coursesTable)
    .where(eq(coursesTable.id, params.data.courseId));
  const computedFutureRenewalDate =
    courseMeta?.renewalMonths && courseMeta.renewalMonths > 0
      ? addMonths(now, courseMeta.renewalMonths)
      : null;

  if (userCourseProgress) {
    await ensureRetakeFlagTables();
    const saved = await db.transaction(async tx => {
      const [current] = await tx.select().from(progressTable)
        .where(eq(progressTable.id, userCourseProgress.id)).for("update");
      if (!current) return [];
      const [activeFlag] = await tx
        .select()
        .from(quizRetakeFlagsTable)
        .where(and(eq(quizRetakeFlagsTable.progressId, current.id), isNull(quizRetakeFlagsTable.clearedAt)))
        .for("update");

      // If a staff member retakes a flagged completed course and does not pass,
      // keep their historical completion row and retake flag intact so they can retry.
      if (activeFlag && !passed && current.status === "completed") {
        return [{ id: current.id }];
      }

      if (activeFlag && passed) {
        await tx
          .update(quizRetakeFlagsTable)
          .set({
            originalQuizScore: activeFlag.originalQuizScore ?? current.quizScore,
            originalCompletedAt: activeFlag.originalCompletedAt ?? current.completedAt,
            originalRenewalDate: activeFlag.originalRenewalDate ?? current.renewalDate,
            originalCompletionSource: activeFlag.originalCompletionSource ?? current.completionSource,
            clearedAt: now,
            retakeQuizScore: score,
          })
          .where(eq(quizRetakeFlagsTable.id, activeFlag.id));
      }

      const externallyCompleted = current.completionSource === "external";
      return tx.update(progressTable).set({
          quizScore: score,
          status: externallyCompleted ? "completed" : passed ? "completed" : "in_progress",
          progressPercent: externallyCompleted ? 100 : passed ? 100 : current.progressPercent,
          completedAt: externallyCompleted ? undefined : passed ? now : undefined,
          // Preserve existing renewalDate on a flagged retake pass or if a saved renewalDate already exists.
          // For future unflagged online passes without a saved renewalDate, apply course.renewalMonths when configured.
          renewalDate:
            externallyCompleted || !passed || activeFlag || current.renewalDate
              ? undefined
              : computedFutureRenewalDate,
          updatedAt: now,
        }).where(eq(progressTable.id, current.id)).returning({ id: progressTable.id });
    });
    if (!saved.length) {
      res.status(409).json({ error: "Training progress changed while saving your result. Submit your answers again." }); return;
    }
  } else if (passed) {
    // No prior progress record — create one so the completion is persisted
    await db.insert(progressTable).values({
      userId: effectiveUserId,
      courseId: params.data.courseId,
      progressPercent: 100,
      status: "completed",
      quizScore: score,
      completedAt: now,
      renewalDate: computedFutureRenewalDate,
    });
  }

  res.json({ score, passed, totalQuestions: total, correctAnswers: correct });
});

export default router;
