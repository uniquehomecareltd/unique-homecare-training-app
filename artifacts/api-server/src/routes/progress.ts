import { Router } from "express";
import { db } from "@workspace/db";
import { progressTable, quizzesTable, coursesTable, usersTable, clientStaffAssignmentsTable, competencyAssessmentHistoryTable, quizRetakeFlagsTable } from "@workspace/db";
import { eq, and, ne, or, asc, inArray } from "drizzle-orm";
import {
  GetUserProgressParams,
  UpsertProgressBody,
  MarkCourseCompleteParams,
  MarkCourseCompleteBody,
  RecordExternalCompletionBody,
  RecordCompetencyBody,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { canAccessCourse } from "../lib/course-access";
import { withAssurance } from "../lib/training-assurance";
import { ensureRetakeFlagTables } from "../lib/quiz-catalogue-integrity";
import bulkCompletionsRouter from "./bulk-completions";
import bulkCompetencyRouter from "./bulk-competency";

const router = Router();
router.use(bulkCompletionsRouter);
router.use(bulkCompetencyRouter);

let retakeTablesReady: Promise<void> | null = null;
function readyRetakeTables() {
  if (!retakeTablesReady) {
    retakeTablesReady = ensureRetakeFlagTables().catch((err) => {
      retakeTablesReady = null;
      throw err;
    });
  }
  return retakeTablesReady;
}

async function attachRetakeFlags<T extends { id: number }>(records: T[]) {
  if (records.length === 0) {
    return records.map(record => ({
      ...record,
      retakeRequired: false,
      retakeReason: null as string | null,
      retakeFlaggedAt: null as Date | null,
      retakeClearedAt: null as Date | null,
      originalCompletedAt: null as Date | null,
      originalQuizScore: null as number | null,
    }));
  }
  await readyRetakeTables();
  const ids = records.map(record => record.id);
  const flags = await db
    .select({
      progressId: quizRetakeFlagsTable.progressId,
      reason: quizRetakeFlagsTable.reason,
      flaggedAt: quizRetakeFlagsTable.flaggedAt,
      clearedAt: quizRetakeFlagsTable.clearedAt,
      originalCompletedAt: quizRetakeFlagsTable.originalCompletedAt,
      originalQuizScore: quizRetakeFlagsTable.originalQuizScore,
    })
    .from(quizRetakeFlagsTable)
    .where(inArray(quizRetakeFlagsTable.progressId, ids));
  const flagByProgress = new Map(flags.map(flag => [flag.progressId, flag]));
  return records.map(record => {
    const flag = flagByProgress.get(record.id);
    return {
      ...record,
      retakeRequired: Boolean(flag && !flag.clearedAt),
      retakeReason: flag?.reason ?? null,
      retakeFlaggedAt: flag?.flaggedAt ?? null,
      retakeClearedAt: flag?.clearedAt ?? null,
      originalCompletedAt: flag?.originalCompletedAt ?? null,
      originalQuizScore: flag?.originalQuizScore ?? null,
    };
  });
}

async function attachCompetencyHistory<T extends { id: number }>(records: T[]) {
  if (records.length === 0) return records.map(record => ({ ...record, competencyHistory: [] }));
  const ids = records.map(record => record.id);
  const history = await db
    .select({
      id: competencyAssessmentHistoryTable.id,
      progressId: competencyAssessmentHistoryTable.progressId,
      action: competencyAssessmentHistoryTable.action,
      assessedAt: competencyAssessmentHistoryTable.assessedAt,
      reviewDate: competencyAssessmentHistoryTable.reviewDate,
      evidence: competencyAssessmentHistoryTable.evidence,
      withdrawalReason: competencyAssessmentHistoryTable.withdrawalReason,
      recordedBy: competencyAssessmentHistoryTable.recordedBy,
      recordedByName: usersTable.name,
      recordedAt: competencyAssessmentHistoryTable.recordedAt,
    })
    .from(competencyAssessmentHistoryTable)
    .leftJoin(usersTable, eq(competencyAssessmentHistoryTable.recordedBy, usersTable.id))
    .where(inArray(competencyAssessmentHistoryTable.progressId, ids))
    .orderBy(asc(competencyAssessmentHistoryTable.id));
  const historyByProgress = new Map<number, typeof history>();
  for (const entry of history) {
    const entries = historyByProgress.get(entry.progressId) ?? [];
    entries.push(entry);
    historyByProgress.set(entry.progressId, entries);
  }
  return records.map(record => ({
    ...record,
    competencyHistory: historyByProgress.get(record.id)?.map(({ progressId: _progressId, ...entry }) => entry) ?? [],
  }));
}

router.get("/progress/all", requireAdmin, async (_req, res) => {
  // Admin-only: returns org-wide progress records scoped to training-relevant
  // fields only. Explicitly select columns to prevent future schema additions
  // from leaking unintended fields.
  const records = await db
    .select({
      id: progressTable.id,
      userId: progressTable.userId,
      courseId: progressTable.courseId,
      status: progressTable.status,
      progressPercent: progressTable.progressPercent,
      lastLessonId: progressTable.lastLessonId,
      quizScore: progressTable.quizScore,
      completedAt: progressTable.completedAt,
      renewalDate: progressTable.renewalDate,
      completionSource: progressTable.completionSource,
      externalEvidence: progressTable.externalEvidence,
      externalRecordedBy: progressTable.externalRecordedBy,
      externalRecordedAt: progressTable.externalRecordedAt,
      competencyConfirmedAt: progressTable.competencyConfirmedAt,
      competencyExpiresAt: progressTable.competencyExpiresAt,
      competencyEvidence: progressTable.competencyEvidence,
      competencyRecordedBy: progressTable.competencyRecordedBy,
      updatedAt: progressTable.updatedAt,
    })
    .from(progressTable);
  res.json(await attachRetakeFlags(await attachCompetencyHistory(await withAssurance(records, true))));
});

router.get("/users/:userId/progress", requireAuth, async (req, res) => {
  const params = GetUserProgressParams.safeParse({ userId: Number(req.params.userId) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid userId" });
    return;
  }
  if (req.session.role !== "admin" && req.session.userId !== params.data.userId) {
    res.status(403).json({ error: "Access denied" });
    return;
  }
  const records = await db
    .select()
    .from(progressTable)
    .where(eq(progressTable.userId, params.data.userId));
  // Learners need the source for their status label, not the administrator's
  // evidence note or attribution details.
  const decorated = await attachRetakeFlags(await withAssurance(records, req.session.role === "admin"));
  res.json(req.session.role === "admin" ? await attachCompetencyHistory(decorated) : decorated);
});

router.post("/progress", requireAuth, async (req, res) => {
  const body = UpsertProgressBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  if (req.session.role !== "admin" && body.data.userId !== req.session.userId) {
    res.status(403).json({ error: "Access denied" });
    return;
  }
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, body.data.courseId));
  if (!(await canAccessCourse(req, course)) || (req.session.role === "admin" && !course)) {
    res.status(404).json({ error: "Course not found" });
    return;
  }
  if (course?.audience === "managers" && body.data.userId !== req.session.userId) {
    const [recipient] = await db.select({ role: usersTable.role, managesCarers: usersTable.managesCarers })
      .from(usersTable).where(eq(usersTable.id, body.data.userId));
    if (!recipient || (recipient.role !== "admin" && !recipient.managesCarers)) {
      res.status(403).json({ error: "This course is only for people managing carers" });
      return;
    }
  }

  const existing = await db
    .select()
    .from(progressTable)
    .where(
      and(
        eq(progressTable.userId, body.data.userId),
        eq(progressTable.courseId, body.data.courseId)
      )
    );

  // Non-admins must never be able to forge a completed status via this
  // upsert endpoint. Completion is only allowed through the validated
  // POST /progress/:id/complete flow, which checks quiz scores and lesson
  // progress before writing the completed status.
  const isAdmin = req.session.role === "admin";
  const allowedStatus =
    course?.deliveryMode === "external" && body.data.status === "completed" ? undefined :
    isAdmin ? body.data.status : body.data.status === "completed" ? undefined : body.data.status;

  let record;
  if (existing.length > 0) {
    [record] = await db.transaction(async tx => {
      // Read under the same row lock as declaration corrections. A lesson
      // request started before a correction must not resurrect its completion.
      const [current] = await tx.select().from(progressTable)
        .where(eq(progressTable.id, existing[0].id)).for("update");
      if (!current) return [];
      const newStatus = current.completionSource === "external" || (!isAdmin && current.status === "completed")
        ? "completed" : (allowedStatus ?? current.status);
      return tx.update(progressTable).set({
        progressPercent: current.completionSource === "external" ? 100 : body.data.progressPercent,
        lastLessonId: body.data.lastLessonId ?? current.lastLessonId,
        status: newStatus,
        updatedAt: new Date(),
      }).where(eq(progressTable.id, current.id)).returning();
    });
  } else {
    [record] = await db
      .insert(progressTable)
      .values({
        userId: body.data.userId,
        courseId: body.data.courseId,
        progressPercent: body.data.progressPercent,
        lastLessonId: body.data.lastLessonId,
        status: allowedStatus ?? "in_progress",
      })
      .returning();
  }
  if (!record) {
    res.status(409).json({ error: "Training progress changed. Refresh and try again." }); return;
  }
  res.json((await withAssurance([record], req.session.role === "admin"))[0]);
});

router.post("/progress/external-completion", requireAdmin, async (req, res) => {
  const body = RecordExternalCompletionBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { userId, courseId, completedOn, renewOn } = body.data;
  const evidence = body.data.evidence.trim();
  const completedAt = completedOn;
  const renewalDate = renewOn ?? null;
  if (evidence.length < 3 || completedAt > new Date() || (renewalDate && renewalDate <= completedAt)) {
    res.status(400).json({ error: "Enter a valid past completion date, a later renewal date, and evidence details." });
    return;
  }

  const [[user], [course]] = await Promise.all([
    db.select({ id: usersTable.id, role: usersTable.role, managesCarers: usersTable.managesCarers })
      .from(usersTable).where(eq(usersTable.id, userId)),
    db.select({ id: coursesTable.id, status: coursesTable.status, audience: coursesTable.audience, clientId: coursesTable.clientId })
      .from(coursesTable).where(eq(coursesTable.id, courseId)),
  ]);
  if (!user || !course || course.status !== "published") {
    res.status(404).json({ error: "Staff member or published course not found" });
    return;
  }
  if (course.audience === "managers" && user.role !== "admin" && !user.managesCarers) {
    res.status(403).json({ error: "This course is only for people managing carers" });
    return;
  }
  if (course.clientId != null) {
    const [assignment] = await db.select({ id: clientStaffAssignmentsTable.id })
      .from(clientStaffAssignmentsTable)
      .where(and(eq(clientStaffAssignmentsTable.clientId, course.clientId), eq(clientStaffAssignmentsTable.userId, userId)));
    if (!assignment) {
      res.status(403).json({ error: "Staff member is not assigned to this client" });
      return;
    }
  }
  const now = new Date();
  const values = {
    status: "completed" as const,
    progressPercent: 100,
    completedAt,
    renewalDate,
    completionSource: "external",
    externalEvidence: evidence,
    externalRecordedBy: req.session.userId!,
    externalRecordedAt: now,
    updatedAt: now,
  };
  const [record] = await db.insert(progressTable)
    .values({ userId, courseId, ...values })
    .onConflictDoUpdate({
      target: [progressTable.userId, progressTable.courseId],
      set: values,
      setWhere: or(ne(progressTable.status, "completed"), eq(progressTable.completionSource, "external")),
    })
    .returning();
  if (!record) {
    res.status(409).json({ error: "This course was already completed in the app. Its completion was not changed." });
    return;
  }
  res.json((await withAssurance([record!], true))[0]);
});

router.delete("/progress/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const deleted = await db.delete(progressTable).where(eq(progressTable.id, id)).returning();
  if (deleted.length === 0) {
    res.status(404).json({ error: "Progress record not found" });
    return;
  }
  res.status(204).send();
});

router.post("/progress/competency", requireAdmin, async (req, res) => {
  const body = RecordCompetencyBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Enter valid staff, course and dated competency evidence." }); return; }
  const { userId, courseId, revoke, confirmedAt, expiresAt, evidence, withdrawalReason } = body.data;
  const [[course], [record], [user]] = await Promise.all([
    db.select().from(coursesTable).where(eq(coursesTable.id, courseId)),
    db.select().from(progressTable).where(and(eq(progressTable.userId, userId), eq(progressTable.courseId, courseId))),
    db.select().from(usersTable).where(eq(usersTable.id, userId)),
  ]);
  const requiresPractical = Boolean(course?.requiresCompetency || course?.deliveryMode === "blended");
  if (!course || !record || !user || !requiresPractical || record.status !== "completed") {
    res.status(400).json({ error: "Record knowledge completion first for a course requiring separate competency assessment." }); return;
  }
  if (course.audience === "managers" && user.role !== "admin" && !user.managesCarers) {
    res.status(403).json({ error: "Staff member is not eligible for this course" }); return;
  }
  if (!revoke && (!confirmedAt || confirmedAt > new Date() || !evidence || evidence.trim().length < 10 ||
    (expiresAt && expiresAt <= confirmedAt))) {
    res.status(400).json({ error: "Use a past assessment date, specific evidence and an expiry later than assessment if applicable." }); return;
  }
  if (revoke && (!withdrawalReason || withdrawalReason.trim().length < 10)) {
    res.status(400).json({ error: "Enter a specific reason for withdrawing this competence record." }); return;
  }

  const changedAt = new Date();
  const assessmentSaved = await db.transaction(async tx => {
    const [current] = await tx.select().from(progressTable).where(eq(progressTable.id, record.id)).for("update");
    if (!current) throw new Error("Progress record disappeared while recording competency history");
    if (current.status !== "completed") return false;

    let existingHistory = await tx
      .select({ action: competencyAssessmentHistoryTable.action })
      .from(competencyAssessmentHistoryTable)
      .where(eq(competencyAssessmentHistoryTable.progressId, current.id))
      .orderBy(asc(competencyAssessmentHistoryTable.id));

    // Preserve a pre-history competency summary before the first update. Its
    // original recording timestamp may not exist, so leave recordedAt null.
    if (existingHistory.length === 0 && current.competencyConfirmedAt) {
      await tx.insert(competencyAssessmentHistoryTable).values({
        progressId: current.id,
        userId,
        courseId,
        action: "assessment",
        assessedAt: current.competencyConfirmedAt,
        reviewDate: current.competencyExpiresAt,
        evidence: current.competencyEvidence,
        recordedBy: current.competencyRecordedBy,
        recordedAt: null,
      });
      existingHistory = [{ action: "assessment" }];
    }

    const hasPriorAssessment = Boolean(current.competencyConfirmedAt) ||
      existingHistory.some(entry => entry.action === "assessment" || entry.action === "reassessment");
    const action = revoke
      ? "revocation"
      : hasPriorAssessment ? "reassessment" : "assessment";

    await tx.insert(competencyAssessmentHistoryTable).values({
      progressId: current.id,
      userId,
      courseId,
      action,
      assessedAt: revoke ? null : confirmedAt!,
      reviewDate: revoke ? null : expiresAt ?? null,
      evidence: revoke ? null : evidence!.trim(),
      withdrawalReason: revoke ? withdrawalReason!.trim() : null,
      recordedBy: req.session.userId!,
      recordedAt: changedAt,
    });

    await tx.update(progressTable).set({
      competencyConfirmedAt: revoke ? null : confirmedAt!,
      competencyExpiresAt: revoke ? null : expiresAt ?? null,
      competencyEvidence: revoke ? null : evidence!.trim(),
      competencyRecordedBy: revoke ? null : req.session.userId!,
      updatedAt: changedAt,
    }).where(eq(progressTable.id, current.id));
    return true;
  });
  if (!assessmentSaved) {
    res.status(409).json({ error: "Knowledge completion changed. Refresh before recording practical competence." }); return;
  }
  req.log.info({ userId, courseId, revoke, adminId: req.session.userId }, "Practical competency evidence updated");
  res.status(204).send();
});

router.post("/progress/:id/complete", requireAuth, async (req, res) => {
  const params = MarkCourseCompleteParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const body = MarkCourseCompleteBody.safeParse(req.body ?? {});

  const [progressRecord] = await db
    .select()
    .from(progressTable)
    .where(eq(progressTable.id, params.data.id));
  if (!progressRecord) {
    res.status(404).json({ error: "Progress record not found" });
    return;
  }
  if (progressRecord.completionSource === "external") {
    res.status(409).json({ error: "External completion is managed by an administrator in the training matrix" });
    return;
  }

  if (req.session.role !== "admin" && progressRecord.userId !== req.session.userId) {
    res.status(403).json({ error: "Access denied" });
    return;
  }
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, progressRecord.courseId));
  if (!(await canAccessCourse(req, course))) {
    res.status(404).json({ error: "Course not found" });
    return;
  }
  if (course?.deliveryMode === "external") {
    res.status(403).json({ error: "Official external training requires administrator-recorded certificate evidence, not in-app completion." }); return;
  }

  const [quiz] = await db
    .select()
    .from(quizzesTable)
    .where(eq(quizzesTable.courseId, progressRecord.courseId));

  if (quiz) {
    if (progressRecord.quizScore == null || progressRecord.quizScore < quiz.passingScore) {
      res.status(403).json({ error: "Course quiz must be passed before marking complete" });
      return;
    }
  }

  const now = new Date();

  const [updated] = await db
    .update(progressTable)
    .set({
      status: "completed",
      progressPercent: 100,
      completedAt: now,
      renewalDate: progressRecord.renewalDate,
      quizScore: body.success && body.data.quizScore != null ? body.data.quizScore : undefined,
      updatedAt: now,
    })
    .where(eq(progressTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Progress record not found" });
    return;
  }
  res.json((await withAssurance([updated], req.session.role === "admin"))[0]);
});

export default router;
