import { isDeepStrictEqual } from "node:util";
import { Router } from "express";
import { and, asc, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { db, bulkCompletionDeclarationsTable as declarations, progressTable, usersTable,
  type BulkCompletionEntry, type Progress } from "@workspace/db";
import {
  ListBulkCompletionDeclarationsParams, ListBulkCompletionDeclarationsResponse,
  ExportBulkCompletionDeclarationParams, ExportAllBulkCompletionDeclarationsParams,
  ExportAllBulkCompletionDeclarationsQueryParams,
  ExportSelectedBulkCompletionDeclarationsQueryParams,
  ReverseBulkCompletionDeclarationParams, ReverseBulkCompletionDeclarationBody,
  ReverseBulkCompletionDeclarationResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../middleware/auth";

const router = Router();

// Conservative by design: ANY subsequent progress/evidence change makes the
// declaration unsafe to undo automatically. Never infer ownership from prose,
// timestamps alone, or the currently displayed completion source.
function unchanged(entry: BulkCompletionEntry, record?: Progress): boolean {
  return Boolean(record && isDeepStrictEqual(
    entry.recordedSnapshot, JSON.parse(JSON.stringify(record)),
  ));
}

function csvCell(value: unknown): string {
  const text = value == null ? "" : value instanceof Date ? value.toISOString() : String(value);
  const safeText = /^[\t\r\n ]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

const declarationCsvColumns = [
  "Declaration ID", "Staff member", "Staff ID", "Course", "Course ID",
  "Completion date", "Note", "Recorded by", "Recording administrator ID",
  "Recorded at", "Corrected at", "Correcting administrator", "Correcting administrator ID",
  "Correction reason",
];

function declarationCsvRows(
  declaration: typeof declarations.$inferSelect,
  staffName: string,
  names: Map<number, string>,
): unknown[][] {
  const recordedByName = names.get(declaration.recordedBy) ?? `Administrator ${declaration.recordedBy}`;
  const reversedByName = declaration.reversedBy
    ? names.get(declaration.reversedBy) ?? `Administrator ${declaration.reversedBy}`
    : "";
  return declaration.entries.length
    ? declaration.entries.map(entry => [
      declaration.id, staffName, declaration.userId, entry.courseTitle, entry.courseId,
      declaration.completedOn, declaration.note, recordedByName, declaration.recordedBy,
      declaration.recordedAt, declaration.reversedAt, reversedByName, declaration.reversedBy,
      declaration.reversalReason,
    ])
    : [[
      declaration.id, staffName, declaration.userId, "", "", declaration.completedOn,
      declaration.note, recordedByName, declaration.recordedBy, declaration.recordedAt,
      declaration.reversedAt, reversedByName, declaration.reversedBy, declaration.reversalReason,
    ]];
}

function declarationCsv(
  declaration: typeof declarations.$inferSelect,
  staffName: string,
  names: Map<number, string>,
): string {
  return [declarationCsvColumns, ...declarationCsvRows(declaration, staffName, names)]
    .map(row => row.map(csvCell).join(",")).join("\r\n");
}

function isCalendarDate(value: string | undefined): value is string {
  if (value === undefined) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

router.get("/users/:userId/bulk-completions", requireAdmin, async (req, res): Promise<void> => {
  const params = ListBulkCompletionDeclarationsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid staff member." }); return; }
  const userId = params.data.userId;
  const [history, records, admins] = await Promise.all([
    db.select().from(declarations).where(eq(declarations.userId, userId)).orderBy(desc(declarations.id)),
    db.select().from(progressTable).where(eq(progressTable.userId, userId)),
    db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable),
  ]);
  const names = new Map(admins.map(user => [user.id, user.name]));
  res.json(ListBulkCompletionDeclarationsResponse.parse(history.map(batch => ({
    id: batch.id, userId: batch.userId, completedOn: batch.completedOn, note: batch.note,
    recordedBy: batch.recordedBy, recordedByName: names.get(batch.recordedBy) ?? null,
    recordedAt: batch.recordedAt,
    reversedAt: batch.reversedAt,
    reversedByName: batch.reversedBy ? names.get(batch.reversedBy) ?? `Administrator ${batch.reversedBy}` : null,
    reversalReason: batch.reversalReason,
    courses: batch.entries.map(entry => {
      const eligible = !batch.reversedAt && unchanged(entry, records.find(record => record.id === entry.progressId));
      return {
        courseId: entry.courseId, title: entry.courseTitle, eligible,
        outcome: batch.reversedCourseIds.includes(entry.courseId) ? "reversed" :
          batch.reversedAt ? "preserved" : eligible ? "eligible" : "changed",
        previousStatus: entry.previous.status, previousPercent: entry.previous.progressPercent,
      };
    }),
  }))));
});

router.get("/users/:userId/bulk-completions/export", requireAdmin, async (req, res): Promise<void> => {
  const params = ExportAllBulkCompletionDeclarationsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid staff member." }); return; }
  const query = ExportAllBulkCompletionDeclarationsQueryParams.safeParse(req.query);
  if (!query.success || !isCalendarDate(query.data.startDate) || !isCalendarDate(query.data.endDate)) {
    res.status(400).json({ error: "Enter valid completion dates in YYYY-MM-DD format." });
    return;
  }
  const { startDate, endDate } = query.data;
  if (startDate && endDate && startDate > endDate) {
    res.status(400).json({ error: "The end completion date must be on or after the start date." });
    return;
  }
  const { userId } = params.data;
  const conditions = [
    eq(declarations.userId, userId),
    ...(startDate ? [gte(declarations.completedOn, startDate)] : []),
    ...(endDate ? [lte(declarations.completedOn, endDate)] : []),
  ];
  const history = await db.select().from(declarations)
    .where(and(...conditions)).orderBy(desc(declarations.id));
  const actorIds = [...new Set([
    userId,
    ...history.flatMap(declaration => [
      declaration.recordedBy,
      ...(declaration.reversedBy ? [declaration.reversedBy] : []),
    ]),
  ])];
  const people = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable)
    .where(inArray(usersTable.id, actorIds));
  const names = new Map(people.map(person => [person.id, person.name]));
  const staffName = names.get(userId) ?? `Staff member ${userId}`;
  const rows = history.flatMap(declaration => declarationCsvRows(declaration, staffName, names));
  const csv = [declarationCsvColumns, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");

  res.status(200);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="prior-completion-declarations-${userId}.csv"`);
  res.send(`\uFEFF${csv}`);
});

router.get("/bulk-completions/export", requireAdmin, async (req, res): Promise<void> => {
  const rawUserIds = Array.isArray(req.query.userIds) ? req.query.userIds : [req.query.userIds];
  const parsed = ExportSelectedBulkCompletionDeclarationsQueryParams.safeParse({ userIds: rawUserIds });
  if (!parsed.success || new Set(parsed.data.userIds).size !== parsed.data.userIds.length) {
    res.status(400).json({ error: "Choose between 1 and 500 unique staff members." });
    return;
  }
  const userIds = parsed.data.userIds;
  const selectedPeople = await db.select({ id: usersTable.id, name: usersTable.name, role: usersTable.role })
    .from(usersTable).where(inArray(usersTable.id, userIds));
  if (selectedPeople.length !== userIds.length
    || selectedPeople.some(person => person.role !== "trainee" && person.role !== "admin")) {
    res.status(400).json({ error: "One or more selected staff members are unavailable." });
    return;
  }
  const history = await db.select().from(declarations)
    .where(inArray(declarations.userId, userIds))
    .orderBy(asc(declarations.userId), desc(declarations.id));
  const actorIds = [...new Set([
    ...userIds,
    ...history.flatMap(declaration => [
      declaration.recordedBy,
      ...(declaration.reversedBy ? [declaration.reversedBy] : []),
    ]),
  ])];
  const people = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable)
    .where(inArray(usersTable.id, actorIds));
  const names = new Map(people.map(person => [person.id, person.name]));
  const rows = history.flatMap(declaration => declarationCsvRows(
    declaration,
    names.get(declaration.userId) ?? `Staff member ${declaration.userId}`,
    names,
  ));
  const csv = [declarationCsvColumns, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");

  res.status(200);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="prior-completion-audit.csv"');
  res.send(`\uFEFF${csv}`);
});

router.get("/users/:userId/bulk-completions/:declarationId/export", requireAdmin, async (req, res): Promise<void> => {
  const params = ExportBulkCompletionDeclarationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid declaration." }); return; }
  const { userId, declarationId } = params.data;
  const [batch] = await db.select().from(declarations).where(and(
    eq(declarations.id, declarationId), eq(declarations.userId, userId),
  ));
  if (!batch) { res.status(404).json({ error: "Declaration not found for this staff member." }); return; }

  const userIds = [batch.userId, batch.recordedBy, ...(batch.reversedBy ? [batch.reversedBy] : [])];
  const people = await db.select({ id: usersTable.id, name: usersTable.name })
    .from(usersTable).where(inArray(usersTable.id, userIds));
  const names = new Map(people.map(person => [person.id, person.name]));
  const staffName = names.get(batch.userId) ?? `Staff member ${batch.userId}`;
  res.status(200);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="prior-completion-declaration-${batch.id}.csv"`);
  res.send(`\uFEFF${declarationCsv(batch, staffName, names)}`);
});

router.post("/users/:userId/bulk-completions/:declarationId/reverse", requireAdmin, async (req, res): Promise<void> => {
  const params = ReverseBulkCompletionDeclarationParams.safeParse(req.params);
  const body = ReverseBulkCompletionDeclarationBody.safeParse(req.body);
  if (!params.success || !body.success || !body.data.confirmed || body.data.reason.trim().length < 10
    || new Set(body.data.courseIds).size !== body.data.courseIds.length) {
    res.status(400).json({ error: "Review the affected courses, confirm and provide a correction reason of at least 10 characters." });
    return;
  }
  const { userId, declarationId } = params.data;
  const result = await db.transaction(async tx => {
    const [batch] = await tx.select().from(declarations).where(and(
      eq(declarations.id, declarationId), eq(declarations.userId, userId),
    )).for("update");
    if (!batch) return { status: 404, error: "Declaration not found for this staff member." };
    if (batch.reversedAt) return { status: 409, error: "This declaration has already been corrected. Refresh its history." };
    const records = await tx.select().from(progressTable).where(and(
      eq(progressTable.userId, userId),
      inArray(progressTable.id, batch.entries.map(entry => entry.progressId)),
    )).orderBy(progressTable.courseId).for("update");
    const eligible = batch.entries.filter(entry => unchanged(entry, records.find(record => record.id === entry.progressId)));
    const reviewed = new Set(body.data.courseIds);
    // Reject stale previews atomically, rather than reversing an unreviewed
    // subset or silently ignoring an assessment recorded during confirmation.
    if (!eligible.length || eligible.length !== reviewed.size || eligible.some(entry => !reviewed.has(entry.courseId))) {
      return { status: 409, error: "These records changed after review. Refresh the history and confirm the current affected courses." };
    }
    const now = new Date();
    for (const entry of eligible) {
      await tx.update(progressTable).set({
        ...entry.previous,
        completedAt: entry.previous.completedAt ? new Date(entry.previous.completedAt) : null,
        externalRecordedAt: entry.previous.externalRecordedAt ? new Date(entry.previous.externalRecordedAt) : null,
        updatedAt: now,
      }).where(and(eq(progressTable.id, entry.progressId), eq(progressTable.userId, userId)));
    }
    await tx.update(declarations).set({
      reversedAt: now, reversedBy: req.session.userId!, reversalReason: body.data.reason.trim(),
      reversedCourseIds: eligible.map(entry => entry.courseId),
    }).where(eq(declarations.id, declarationId));
    return { reversed: eligible.length, preserved: batch.entries.length - eligible.length };
  });
  if (result.status !== undefined) { res.status(result.status).json({ error: result.error }); return; }
  res.json(ReverseBulkCompletionDeclarationResponse.parse(result));
});

export default router;
