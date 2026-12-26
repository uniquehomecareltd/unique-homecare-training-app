import { createHash } from "node:crypto";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

// Fingerprint only the workbook text: title, guide, and quiz edits do not reset completion.
export function workbookRevision(workbook: string | null): string {
  return createHash("md5").update(workbook ?? "").digest("hex");
}

export function workbookIsCurrent(
  completions: Record<string, string> | null,
  lessonId: number,
  workbook: string | null,
): boolean {
  return !!completions && !Array.isArray(completions)
    && completions[String(lessonId)] === workbookRevision(workbook);
}

// Legacy progress rows hold lesson IDs only. Take a one-time snapshot of the
// current workbooks before startup seeders can update their text.
export async function backfillWorkbookRevisions(): Promise<void> {
  // Schema push is not a prerequisite for deployments with an existing column.
  await db.execute(sql`ALTER TABLE progress ALTER COLUMN completed_workbook_lessons SET DEFAULT '{}'::jsonb`);
  await db.execute(sql`
    UPDATE progress AS p
    SET completed_workbook_lessons = COALESCE((
      SELECT jsonb_object_agg(l.id::text, md5(COALESCE(l.workbook, '')))
      FROM jsonb_array_elements_text(p.completed_workbook_lessons) AS entry(id)
      JOIN lessons AS l ON l.id = entry.id::integer AND l.course_id = p.course_id
    ), '{}'::jsonb)
    WHERE jsonb_typeof(p.completed_workbook_lessons) = 'array'
  `);
}