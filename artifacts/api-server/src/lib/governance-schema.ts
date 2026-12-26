import { db, coursesTable } from "@workspace/db";
import { eq, isNull, sql } from "drizzle-orm";
import { logger } from "./logger";
import { ensureRetakeFlagTables } from "./quiz-catalogue-integrity";

const ANNUAL_MANDATORY_PATTERNS: RegExp[] = [
  /safeguarding\s+(adults|children|&)/i,
  /moving\s+(&|and)\s+(handling|positioning)/i,
  /manual\s+handling/i,
  /medication/i,
  /fire\s+safety/i,
  /infection\s+(prevention|control)/i,
  /basic\s+life\s+support/i,
  /first\s+aid/i,
];

export function isAnnualMandatoryCourse(title: string): boolean {
  return ANNUAL_MANDATORY_PATTERNS.some((pattern) => pattern.test(title));
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const originalDay = result.getUTCDate();
  result.setUTCMonth(result.getUTCMonth() + months);
  if (result.getUTCDate() < originalDay) {
    result.setUTCDate(0);
  }
  return result;
}

export function formatUkDate(value: Date | string | null | undefined): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

let governanceSchemaReady: Promise<void> | null = null;

export async function ensureGovernanceSchema(): Promise<void> {
  if (!governanceSchemaReady) {
    governanceSchemaReady = (async () => {
      await db.execute(sql`
        ALTER TABLE courses
          ADD COLUMN IF NOT EXISTS renewal_months integer
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS certificate_issue_logs (
          id serial PRIMARY KEY,
          staff_user_id integer NOT NULL,
          course_id integer NOT NULL,
          issued_by_user_id integer NOT NULL,
          certificate_type text NOT NULL DEFAULT 'knowledge_pdf',
          quiz_score integer,
          completed_at timestamp,
          issued_at timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS certificate_issue_logs_issued_at_idx
          ON certificate_issue_logs (issued_at DESC)
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS certificate_issue_logs_staff_course_idx
          ON certificate_issue_logs (staff_user_id, course_id)
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS external_certificate_files (
          id serial PRIMARY KEY,
          progress_id integer NOT NULL,
          user_id integer NOT NULL,
          course_id integer NOT NULL,
          file_name text NOT NULL,
          content_type text NOT NULL,
          size_bytes integer NOT NULL,
          object_path text NOT NULL,
          uploaded_by_user_id integer NOT NULL,
          uploaded_at timestamp NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS external_certificate_files_progress_idx
          ON external_certificate_files (progress_id)
      `);
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS external_certificate_files_user_course_idx
          ON external_certificate_files (user_id, course_id)
      `);
      await ensureRetakeFlagTables();
      await db.execute(sql`
        ALTER TABLE quiz_retake_flags
          ADD COLUMN IF NOT EXISTS signed_off_by text,
          ADD COLUMN IF NOT EXISTS signed_off_by_user_id integer,
          ADD COLUMN IF NOT EXISTS sign_off_note text
      `);
    })().catch((err) => {
      governanceSchemaReady = null;
      throw err;
    });
  }
  return governanceSchemaReady;
}

/**
 * Sets sensible 12-month default renewal periods ONLY on annual mandatory courses
 * where renewal_months is currently NULL. Never overwrites manager-configured
 * values and never alters any progress.renewal_date or competency_expires_at rows.
 */
export async function backfillDefaultCourseRenewalMonths(): Promise<number> {
  await ensureGovernanceSchema();
  const unsetCourses = await db
    .select({ id: coursesTable.id, title: coursesTable.title })
    .from(coursesTable)
    .where(isNull(coursesTable.renewalMonths));

  let updated = 0;
  for (const course of unsetCourses) {
    if (isAnnualMandatoryCourse(course.title)) {
      await db
        .update(coursesTable)
        .set({ renewalMonths: 12 })
        .where(eq(coursesTable.id, course.id));
      updated += 1;
    }
  }
  if (updated > 0) {
    logger.info({ updated }, "Default 12-month renewal periods applied to annual mandatory courses");
  }
  return updated;
}
