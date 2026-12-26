import { Router } from "express";
import { and, asc, eq, inArray } from "drizzle-orm";
import {
  db,
  coursesTable,
  usersTable,
  progressTable,
  clientStaffAssignmentsTable,
  competencyAssessmentHistoryTable,
} from "@workspace/db";
import { RecordBulkCompetencyBody } from "@workspace/api-zod";
import { requireAdmin } from "../middleware/auth";

const router = Router();

router.post("/progress/competency/bulk", requireAdmin, async (req, res) => {
  const parsed = RecordBulkCompetencyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose a course and staff members, then enter the observed assessment date and evidence." });
    return;
  }
  const { courseId, userIds, confirmedAt, expiresAt, confirmed } = parsed.data;
  const rawAssessmentDate = req.body.confirmedAt;
  const rawExpiryDate = req.body.expiresAt;
  const evidence = parsed.data.evidence.trim();
  if (!confirmed || !evidence || evidence.length < 10 ||
    new Set(userIds).size !== userIds.length ||
    typeof rawAssessmentDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(rawAssessmentDate) ||
    confirmedAt.toISOString().slice(0, 10) !== rawAssessmentDate ||
    (rawExpiryDate != null && (typeof rawExpiryDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(rawExpiryDate) ||
      !expiresAt || expiresAt.toISOString().slice(0, 10) !== rawExpiryDate)) ||
    confirmedAt > new Date() || (expiresAt && expiresAt <= confirmedAt)) {
    res.status(400).json({ error: "Use a valid past observation date, specific evidence, a later review date if needed, and confirm each selected person was assessed." });
    return;
  }

  const recordedBy = req.session.userId!;
  const outcome = await db.transaction(async tx => {
    const [course] = await tx.select().from(coursesTable)
      .where(eq(coursesTable.id, courseId)).for("share");
    if (!course || course.status !== "published" || course.deliveryMode === "external" ||
      (!course.requiresCompetency && course.deliveryMode !== "blended")) {
      return { error: "This published course does not support an in-app practical competence sign-off." } as const;
    }
    const users = await tx.select({
      id: usersTable.id, role: usersTable.role, managesCarers: usersTable.managesCarers,
      archivedAt: usersTable.archivedAt,
    }).from(usersTable).where(inArray(usersTable.id, userIds)).for("share");
    const records = await tx.select().from(progressTable)
      .where(and(eq(progressTable.courseId, courseId), inArray(progressTable.userId, userIds)))
      .orderBy(asc(progressTable.userId)).for("update");
    const assignments = course.clientId == null ? [] : await tx.select({
      userId: clientStaffAssignmentsTable.userId,
    }).from(clientStaffAssignmentsTable).where(and(
      eq(clientStaffAssignmentsTable.clientId, course.clientId),
      inArray(clientStaffAssignmentsTable.userId, userIds),
    )).for("share");
    const assignmentUsers = new Set(assignments.map(a => a.userId));
    const usersById = new Map(users.map(user => [user.id, user]));
    const recordsByUserId = new Map(records.map(record => [record.userId, record]));
    const valid = userIds.every(userId => {
      const user = usersById.get(userId);
      const record = recordsByUserId.get(userId);
      return !!user && !user.archivedAt && !!record && record.status === "completed" &&
        (course.audience !== "managers" || user.role === "admin" || user.managesCarers) &&
        (course.clientId == null || assignmentUsers.has(userId));
    });
    if (users.length !== userIds.length || records.length !== userIds.length || !valid) {
      return { error: "One or more selected staff are no longer eligible, assigned, or knowledge-complete. No competence records were changed." } as const;
    }

    const now = new Date();
    let recorded = 0;
    for (const userId of [...userIds].sort((a, b) => a - b)) {
      const current = recordsByUserId.get(userId)!;
      const hasActiveAssessment = !!current.competencyConfirmedAt &&
        (!current.competencyExpiresAt || current.competencyExpiresAt > now);
      if (hasActiveAssessment) continue;

      let history = await tx.select({
        action: competencyAssessmentHistoryTable.action,
      }).from(competencyAssessmentHistoryTable)
        .where(eq(competencyAssessmentHistoryTable.progressId, current.id))
        .orderBy(asc(competencyAssessmentHistoryTable.id));
      if (history.length === 0 && current.competencyConfirmedAt) {
        await tx.insert(competencyAssessmentHistoryTable).values({
          progressId: current.id, userId, courseId,
          action: "assessment",
          assessedAt: current.competencyConfirmedAt,
          reviewDate: current.competencyExpiresAt,
          evidence: current.competencyEvidence,
          recordedBy: current.competencyRecordedBy,
          recordedAt: null,
        });
        history = [{ action: "assessment" }];
      }
      const action = current.competencyConfirmedAt ||
        history.some(entry => entry.action === "assessment" || entry.action === "reassessment")
        ? "reassessment" : "assessment";
      await tx.insert(competencyAssessmentHistoryTable).values({
        progressId: current.id,
        userId,
        courseId,
        action,
        assessedAt: confirmedAt,
        reviewDate: expiresAt ?? null,
        evidence,
        recordedBy,
        recordedAt: now,
      });
      await tx.update(progressTable).set({
        competencyConfirmedAt: confirmedAt,
        competencyExpiresAt: expiresAt ?? null,
        competencyEvidence: evidence,
        competencyRecordedBy: recordedBy,
        updatedAt: now,
      }).where(eq(progressTable.id, current.id));
      recorded++;
    }
    return { recorded, preserved: userIds.length - recorded } as const;
  });

  if ("error" in outcome) {
    res.status(409).json({ error: outcome.error });
    return;
  }
  req.log.info({ courseId, selectedCount: userIds.length, ...outcome, recordedBy },
    "Bulk practical competency assessments recorded");
  res.json(outcome);
});

export default router;
