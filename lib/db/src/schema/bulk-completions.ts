import { pgTable, serial, integer, text, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import type { Progress } from "./progress";

export type BulkCompletionState = Pick<Progress, "status" | "progressPercent" | "completionSource" |
  "externalEvidence" | "externalRecordedBy"> & {
  completedAt: string | null;
  externalRecordedAt: string | null;
};

export type BulkCompletionEntry = {
  progressId: number;
  courseId: number;
  courseTitle: string;
  previous: BulkCompletionState;
  recordedSnapshot: Record<string, unknown>;
};

// No cascading foreign keys: the declaration and correction must remain
// attributable even after a staff member, course or progress row is removed.
export const bulkCompletionDeclarationsTable = pgTable("bulk_completion_declarations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  completedOn: text("completed_on").notNull(),
  note: text("note").notNull(),
  recordedBy: integer("recorded_by").notNull(),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
  entries: jsonb("entries").$type<BulkCompletionEntry[]>().notNull(),
  reversedAt: timestamp("reversed_at"),
  reversedBy: integer("reversed_by"),
  reversalReason: text("reversal_reason"),
  reversedCourseIds: jsonb("reversed_course_ids").$type<number[]>().notNull().default([]),
}, t => [index("bulk_completion_declarations_user_id_idx").on(t.userId)]);
