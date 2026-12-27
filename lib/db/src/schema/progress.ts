import { pgTable, serial, text, timestamp, integer, unique, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const progressTable = pgTable("progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  courseId: integer("course_id").notNull(),
  status: text("status").notNull().default("not_started"),
  progressPercent: integer("progress_percent").notNull().default(0),
  lastLessonId: integer("last_lesson_id"),
  quizScore: integer("quiz_score"),
  completedAt: timestamp("completed_at"),
  renewalDate: timestamp("renewal_date"),
  completionSource: text("completion_source"),
  externalEvidence: text("external_evidence"),
  externalRecordedBy: integer("external_recorded_by"),
  externalRecordedAt: timestamp("external_recorded_at"),
  competencyConfirmedAt: timestamp("competency_confirmed_at"),
  competencyExpiresAt: timestamp("competency_expires_at"),
  competencyEvidence: text("competency_evidence"),
  competencyRecordedBy: integer("competency_recorded_by"),
  completedWorkbookLessons: jsonb("completed_workbook_lessons").$type<Record<string, string>>().default({}),
  completedLessonChecks: jsonb("completed_lesson_checks").$type<Record<string, string>>().notNull().default({}),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  unique("progress_user_course").on(t.userId, t.courseId),
]);

// Deliberately has no cascading foreign key to progress: these audit events
// remain available even if an administrator later removes a progress row.
export const competencyAssessmentHistoryTable = pgTable("competency_assessment_history", {
  id: serial("id").primaryKey(),
  progressId: integer("progress_id").notNull(),
  userId: integer("user_id").notNull(),
  courseId: integer("course_id").notNull(),
  action: text("action").notNull(),
  assessedAt: timestamp("assessed_at"),
  reviewDate: timestamp("review_date"),
  evidence: text("evidence"),
  withdrawalReason: text("withdrawal_reason"),
  recordedBy: integer("recorded_by"),
  recordedAt: timestamp("recorded_at").defaultNow(),
}, (t) => [
  index("competency_assessment_history_progress_id_id_idx").on(t.progressId, t.id),
]);

// Records completions that predated a built-in quiz correction so staff can retake
// the updated assessment without deleting or overwriting their original audit record.
export const quizRetakeFlagsTable = pgTable("quiz_retake_flags", {
  id: serial("id").primaryKey(),
  progressId: integer("progress_id").notNull(),
  userId: integer("user_id").notNull(),
  courseId: integer("course_id").notNull(),
  reason: text("reason").notNull(),
  flaggedAt: timestamp("flagged_at").defaultNow().notNull(),
  originalQuizScore: integer("original_quiz_score"),
  originalCompletedAt: timestamp("original_completed_at"),
  originalRenewalDate: timestamp("original_renewal_date"),
  originalCompletionSource: text("original_completion_source"),
  clearedAt: timestamp("cleared_at"),
  retakeQuizScore: integer("retake_quiz_score"),
  signedOffBy: text("signed_off_by"),
  signedOffByUserId: integer("signed_off_by_user_id"),
  signOffNote: text("sign_off_note"),
}, (t) => [
  unique("quiz_retake_flags_progress_id_unique").on(t.progressId),
  index("quiz_retake_flags_user_course_idx").on(t.userId, t.courseId),
]);

// Marks one-time startup quiz repairs that trigger retake flagging so subsequent
// startups are idempotent and newer completions on the corrected quiz are not flagged.
export const quizRepairRunsTable = pgTable("quiz_repair_runs", {
  courseTitle: text("course_title").primaryKey(),
  courseId: integer("course_id").notNull(),
  repairedAt: timestamp("repaired_at").defaultNow().notNull(),
});

export const insertProgressSchema = createInsertSchema(progressTable).omit({ id: true, updatedAt: true });
export type InsertProgress = z.infer<typeof insertProgressSchema>;
export type Progress = typeof progressTable.$inferSelect;
export type QuizRetakeFlag = typeof quizRetakeFlagsTable.$inferSelect;
