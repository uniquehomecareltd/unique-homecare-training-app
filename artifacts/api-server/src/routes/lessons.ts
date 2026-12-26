import { Router } from "express";
import { db } from "@workspace/db";
import { lessonsTable, coursesTable, progressTable } from "@workspace/db";
import { eq, asc, and } from "drizzle-orm";
import {
  ListLessonsParams,
  CreateLessonParams,
  CreateLessonBody,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { canAccessCourse } from "../lib/course-access";
import { workbookIsCurrent, workbookRevision } from "../lib/workbook-revision";
import { lessonCheckIsCurrent } from "../lib/lesson-completion";

const router = Router({ mergeParams: true });

router.get("/", requireAuth, async (req, res) => {
  const params = ListLessonsParams.safeParse({ courseId: Number((req.params as Record<string, string>).courseId) });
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
      res.status(404).json({ error: "Course not found" });
      return;
    }
  }
  const lessons = await db
    .select()
    .from(lessonsTable)
    .where(eq(lessonsTable.courseId, params.data.courseId))
    .orderBy(asc(lessonsTable.orderIndex));
  const [progress] = await db.select().from(progressTable).where(and(
    eq(progressTable.courseId, params.data.courseId), eq(progressTable.userId, req.session.userId!)));
  res.json(lessons.map(lesson => ({
    ...lesson, workbookRevision: workbookRevision(lesson.workbook),
    workbookCompleted: workbookIsCurrent(progress?.completedWorkbookLessons ?? null, lesson.id, lesson.workbook),
    knowledgeCheckCompleted: lessonCheckIsCurrent(progress, lesson),
    lessonQuestions: req.session.role === "admin" ? lesson.lessonQuestions
      : Array.isArray(lesson.lessonQuestions) ? lesson.lessonQuestions.map(
        ({ correctIndex: _index, explanation: _explanation, correctAnswer: _answer, ...publicQuestion }) => publicQuestion) : null,
  })));
});

router.post("/", requireAdmin, async (req, res) => {
  const params = CreateLessonParams.safeParse({ courseId: Number((req.params as Record<string, string>).courseId) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid courseId" });
    return;
  }
  const body = CreateLessonBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [lesson] = await db
    .insert(lessonsTable)
    .values({ ...body.data, courseId: params.data.courseId })
    .returning();
  res.status(201).json(lesson);
});

export default router;
