import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, coursesTable, progressTable } from "@workspace/db";
import { eq, isNull } from "drizzle-orm";
import { requireAdmin } from "../middleware/auth";
import { withAssurance } from "../lib/training-assurance";

const router = Router();

router.get("/summary", requireAdmin, async (_req, res) => {
  // Admin-only: aggregate counts only — no individual user or PII data returned.
  const users = await db.select({ id: usersTable.id }).from(usersTable)
    .where(isNull(usersTable.archivedAt));
  const courses = await db
    .select({ id: coursesTable.id })
    .from(coursesTable)
    .where(eq(coursesTable.status, "published"));
  const allProgress = await withAssurance(await db.select().from(progressTable), false);
  const activeUserIds = new Set(users.map(user => user.id));
  const activeProgress = allProgress.filter(progress => activeUserIds.has(progress.userId));

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const completionsThisMonth = activeProgress.filter(
    p => p.requirementsMet && p.completedAt && new Date(p.completedAt) >= startOfMonth
  ).length;

  const completed = activeProgress.filter(p => p.requirementsMet).length;
  const total = activeProgress.length;
  const averageCompletionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const currentlyLearningUserIds = new Set(
    activeProgress
      .filter(p => p.status === "in_progress")
      .map(p => p.userId)
  );

  res.json({
    totalUsers: users.length,
    totalCourses: courses.length,
    completionsThisMonth,
    averageCompletionRate,
    activeTrainees: currentlyLearningUserIds.size,
  });
});

router.get("/recent-activity", requireAdmin, async (_req, res) => {
  // Admin-only: explicitly select the minimum columns needed from each table.
  // User PII fields (email, phone, address, etc.) are not fetched — only name
  // is needed to label activity items in the admin dashboard.
  const progress = await db
    .select({
      id: progressTable.id,
      userId: progressTable.userId,
      courseId: progressTable.courseId,
      status: progressTable.status,
      updatedAt: progressTable.updatedAt,
    })
    .from(progressTable);
  const users = await db
    .select({ id: usersTable.id, name: usersTable.name })
    .from(usersTable)
    .where(isNull(usersTable.archivedAt));
  const courses = await db
    .select({ id: coursesTable.id, title: coursesTable.title })
    .from(coursesTable);

  const usersMap = Object.fromEntries(users.map(u => [u.id, u]));
  const coursesMap = Object.fromEntries(courses.map(c => [c.id, c]));

  const items = progress
    .filter(p => {
      const user = usersMap[p.userId];
      const course = coursesMap[p.courseId];
      return user && course;
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 15)
    .map(p => {
      const user = usersMap[p.userId];
      const course = coursesMap[p.courseId];
      const action = p.status === "completed"
        ? "completed"
        : p.status === "in_progress"
        ? "started"
        : "enrolled in";
      return {
        id: p.id,
        userId: p.userId,
        userName: user.name,
        action,
        courseName: course.title,
        timestamp: p.updatedAt,
      };
    });

  res.json(items);
});

router.get("/course-completion", requireAdmin, async (_req, res) => {
  // Admin-only: aggregate completion statistics per course — no per-user data returned.
  const courses = await db
    .select({ id: coursesTable.id, title: coursesTable.title })
    .from(coursesTable)
    .where(eq(coursesTable.status, "published"));
  const activeUsers = await db.select({ id: usersTable.id }).from(usersTable)
    .where(isNull(usersTable.archivedAt));
  const activeUserIds = new Set(activeUsers.map(user => user.id));
  const allProgress = (await withAssurance(await db.select().from(progressTable), false))
    .filter(progress => activeUserIds.has(progress.userId));

  const stats = courses.map(course => {
    const courseProgress = allProgress.filter(p => p.courseId === course.id);
    const enrolled = courseProgress.length;
    const completed = courseProgress.filter(p => p.requirementsMet).length;
    const completionRate = enrolled > 0 ? Math.round((completed / enrolled) * 100) : 0;
    return {
      courseId: course.id,
      courseName: course.title,
      enrolled,
      completed,
      completionRate,
    };
  });

  res.json(stats);
});

export default router;
