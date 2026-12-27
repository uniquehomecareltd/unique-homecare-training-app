import { Router } from "express";
import { db } from "@workspace/db";
import { coursesTable, lessonsTable, progressTable, clientStaffAssignmentsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListCoursesQueryParams,
  CreateCourseBody,
  GetCourseParams,
  UpdateCourseBody,
  UpdateCourseParams,
  DeleteCourseParams,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { canAccessCourse } from "../lib/course-access";
import { canPublishCourse, courseInventory, courseMetadata, contentFacts } from "../lib/training-coverage";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const isAdmin = req.session.role === "admin";
  const query = ListCoursesQueryParams.safeParse(req.query);
  const { category, status } = query.success ? query.data : {};

  const inventory = await courseInventory();
  const rows = inventory.courses;

  let assignedClientIds: Set<number> | null = null;
  let managesCarers = false;
  if (!isAdmin && req.session.userId) {
    const [user] = await db.select({ managesCarers: usersTable.managesCarers })
      .from(usersTable).where(eq(usersTable.id, req.session.userId));
    managesCarers = user?.managesCarers ?? false;
    const assignments = await db
      .select({ clientId: clientStaffAssignmentsTable.clientId })
      .from(clientStaffAssignmentsTable)
      .where(eq(clientStaffAssignmentsTable.userId, req.session.userId));
    assignedClientIds = new Set(assignments.map((a) => a.clientId));
  }

  const filtered = rows.filter((c) => {
    if (category && c.category !== category) return false;
    if (!isAdmin) {
      if (c.status !== "published") return false;
      if (c.audience !== "all" && !(c.audience === "managers" && managesCarers)) return false;
      if (c.clientId !== null && c.clientId !== undefined) {
        if (!assignedClientIds || !assignedClientIds.has(c.clientId)) return false;
      }
    } else {
      if (status && c.status !== status) return false;
    }
    return true;
  });

  const withCounts = await Promise.all(
    filtered.map(async (course) => {
      const lessons = await db
        .select()
        .from(lessonsTable)
        .where(eq(lessonsTable.courseId, course.id));
      if (isAdmin) {
        const enrolled = await db
          .select()
          .from(progressTable)
          .where(eq(progressTable.courseId, course.id));
        return {
          ...courseMetadata(inventory, course, true),
          lessonCount: lessons.length,
          enrolledCount: enrolled.length,
        };
      }
      return {
        ...courseMetadata(inventory, course),
        lessonCount: lessons.length,
        enrolledCount: 0,
      };
    })
  );

  res.json(withCounts);
});

router.post("/", requireAdmin, async (req, res) => {
  const body = CreateCourseBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [course] = await db
    .insert(coursesTable)
    .values({ ...body.data, status: body.data.status ?? "draft" })
    .returning();
  res.status(201).json({ ...course, lessonCount: 0, enrolledCount: 0 });
});

router.get("/:id", requireAuth, async (req, res) => {
  const isAdmin = req.session.role === "admin";
  const params = GetCourseParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [course] = await db
    .select()
    .from(coursesTable)
    .where(eq(coursesTable.id, params.data.id));
  if (!course) {
    res.status(404).json({ error: "Course not found" });
    return;
  }
  if (!(await canAccessCourse(req, course))) {
    res.status(404).json({ error: "Course not found" });
    return;
  }
  const lessons = await db
    .select()
    .from(lessonsTable)
    .where(eq(lessonsTable.courseId, course.id));
  if (isAdmin) {
    const enrolled = await db
      .select()
      .from(progressTable)
      .where(eq(progressTable.courseId, course.id));
    res.json({ ...courseMetadata(await courseInventory(), course, true), lessonCount: lessons.length, enrolledCount: enrolled.length });
    return;
  }
  res.json({ ...courseMetadata(await courseInventory(), course), lessonCount: lessons.length, enrolledCount: 0 });
});

router.patch("/:id", requireAdmin, async (req, res) => {
  const params = UpdateCourseParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const body = UpdateCourseBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [current] = await db.select().from(coursesTable).where(eq(coursesTable.id, params.data.id));
  if (body.data.status === "published" && current?.status !== "published") {
    const inventory = await courseInventory();
    const candidate = current && { ...current, ...body.data };
    const active = inventory.mappings.filter(m => m.active && m.courseId === params.data.id);
    if (!candidate || !(await canPublishCourse(params.data.id)) ||
      active.some(m => m.reviewedHash !== contentFacts(inventory, candidate).contentHash)) {
      res.status(409).json({ error: "Review the latest mapped course content in Training coverage before publishing. Save metadata changes as a draft before reviewing." });
      return;
    }
  }
  const [updated] = await db
    .update(coursesTable)
    .set(body.data)
    .where(eq(coursesTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Course not found" });
    return;
  }
  const lessons = await db.select().from(lessonsTable).where(eq(lessonsTable.courseId, updated.id));
  const enrolled = await db.select().from(progressTable).where(eq(progressTable.courseId, updated.id));
  res.json({ ...updated, lessonCount: lessons.length, enrolledCount: enrolled.length });
});

router.delete("/:id", requireAdmin, async (req, res) => {
  const params = DeleteCourseParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(coursesTable).where(eq(coursesTable.id, params.data.id));
  res.status(204).send();
});

export default router;
