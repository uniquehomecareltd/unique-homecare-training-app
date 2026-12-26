import { Router } from "express";
import { and, eq, inArray } from "drizzle-orm";
import { db, usersTable, coursesTable, progressTable, clientStaffAssignmentsTable,
  bulkCompletionDeclarationsTable, type BulkCompletionEntry, type Progress } from "@workspace/db";
import { RecordBulkCompletionBody, RecordBulkCompletionResponse } from "@workspace/api-zod";
import { requireAdmin } from "../middleware/auth";
import bulkCompletionCorrectionsRouter from "./bulk-completion-corrections";

const router = Router();
router.use(bulkCompletionCorrectionsRouter);

function previousState(record: Progress): BulkCompletionEntry["previous"] {
  return {
    status: record.status, progressPercent: record.progressPercent,
    completedAt: record.completedAt?.toISOString() ?? null,
    completionSource: record.completionSource, externalEvidence: record.externalEvidence,
    externalRecordedBy: record.externalRecordedBy,
    externalRecordedAt: record.externalRecordedAt?.toISOString() ?? null,
  };
}

router.post("/progress/bulk-completion", requireAdmin, async (req, res) => {
  const parsed = RecordBulkCompletionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose a staff member, courses, actual completion date and a completion note." });
    return;
  }
  const { userId, courseIds, completedOn, confirmed } = parsed.data;
  const rawDate = req.body.completedOn;
  const note = parsed.data.note.trim();
  if (!confirmed || note.length < 3 || new Set(courseIds).size !== courseIds.length
    || typeof rawDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    || completedOn.toISOString().slice(0, 10) !== rawDate
    || completedOn > new Date()) {
    res.status(400).json({ error: "Confirm the prior completions and enter a valid past date, note and unique course selection." });
    return;
  }
  const recordedBy = req.session.userId!;
  type TransactionResult = { error: string } | {
    recorded: number;
    preserved: number;
    courses: { courseId: number; title: string; outcome: "recorded" | "preserved" }[];
  };
  let result: TransactionResult;
  try {
    result = await db.transaction(async tx => {
      // Keep manager responsibility and role stable until every selected
      // course and its audit entry have been committed. An earlier eligibility
      // change is observed here; a later one waits for this declaration.
      const [user] = await tx.select().from(usersTable).where(eq(usersTable.id, userId)).for("share");
      if (!user) return { error: "Staff member no longer exists." };
      // Lock the selected courses against publication/eligibility changes until
      // commit. Validate the WHOLE selection before writing any progress.
      const courses = await tx.select().from(coursesTable)
        .where(inArray(coursesTable.id, courseIds)).for("share");
      const assignments = await tx.select().from(clientStaffAssignmentsTable)
        .where(eq(clientStaffAssignmentsTable.userId, userId)).for("share");
      if (courses.length !== courseIds.length || courses.some(course =>
        course.status !== "published" || course.deliveryMode === "external"
        || (course.audience === "managers" && user.role !== "admin" && !user.managesCarers)
        || (course.clientId != null && !assignments.some(a => a.clientId === course.clientId)))) {
        return { error: "The selection includes an unavailable, unassigned or official external course. Refresh the matrix and select eligible courses." };
      }
      let recorded = 0;
      const entries: BulkCompletionEntry[] = [];
      const outcomes: NonNullable<Extract<TransactionResult, { recorded: number }>["courses"]> = [];
      const now = new Date();
      for (const courseId of [...courseIds].sort((a, b) => a - b)) {
        const course = courses.find(item => item.id === courseId)!;
        // Materialise an empty incomplete row when none exists, then lock the
        // real current row before capturing it. A concurrently committed pass
        // must not be replaced or misrepresented as the previous state.
        await tx.insert(progressTable).values({ userId, courseId })
          .onConflictDoNothing({ target: [progressTable.userId, progressTable.courseId] });
        const [current] = await tx.select().from(progressTable)
          .where(and(eq(progressTable.userId, userId), eq(progressTable.courseId, courseId))).for("update");
        if (!current) throw new Error("Progress disappeared while locking declaration");
        if (current.status === "completed") {
          outcomes.push({ courseId, title: course.title, outcome: "preserved" });
          continue;
        }
        const values = {
          status: "completed", progressPercent: 100, completedAt: completedOn,
          // Reuse prior-training recognition, NOT an in-app assessment pass.
          completionSource: "external",
          externalEvidence: `Self-declared prior completion; no in-app quiz pass recorded. ${note}`,
          externalRecordedBy: recordedBy, externalRecordedAt: now, updatedAt: now,
        };
        const [saved] = await tx.update(progressTable).set(values)
          .where(eq(progressTable.id, current.id)).returning();
        entries.push({
          progressId: current.id, courseId,
          courseTitle: course.title,
          previous: previousState(current),
          recordedSnapshot: JSON.parse(JSON.stringify(saved)),
        });
        outcomes.push({ courseId, title: course.title, outcome: "recorded" });
        recorded++;
      }
      if (entries.length) await tx.insert(bulkCompletionDeclarationsTable).values({
        userId, completedOn: rawDate, note, recordedBy, recordedAt: now, entries,
      });
      return { recorded, preserved: courseIds.length - recorded, courses: outcomes };
    });
  } catch (err) {
    req.log.error({ errorType: err instanceof Error ? err.name : "UnknownError" },
      "Bulk completion transaction failed; changes rolled back");
    res.status(500).json({
      error: "Bulk completions could not be saved. No changes were saved. Please try again.",
    });
    return;
  }
  if ("error" in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json(RecordBulkCompletionResponse.parse(result));
});

export default router;
