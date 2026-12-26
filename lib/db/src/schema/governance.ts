import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";

export const certificateIssueLogsTable = pgTable("certificate_issue_logs", {
  id: serial("id").primaryKey(),
  staffUserId: integer("staff_user_id").notNull(),
  courseId: integer("course_id").notNull(),
  issuedByUserId: integer("issued_by_user_id").notNull(),
  certificateType: text("certificate_type").notNull().default("knowledge_pdf"),
  quizScore: integer("quiz_score"),
  completedAt: timestamp("completed_at"),
  issuedAt: timestamp("issued_at").defaultNow().notNull(),
});

export type CertificateIssueLog = typeof certificateIssueLogsTable.$inferSelect;
export type InsertCertificateIssueLog = typeof certificateIssueLogsTable.$inferInsert;

export const externalCertificateFilesTable = pgTable("external_certificate_files", {
  id: serial("id").primaryKey(),
  progressId: integer("progress_id").notNull(),
  userId: integer("user_id").notNull(),
  courseId: integer("course_id").notNull(),
  fileName: text("file_name").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  objectPath: text("object_path").notNull(),
  uploadedByUserId: integer("uploaded_by_user_id").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

export type ExternalCertificateFile = typeof externalCertificateFilesTable.$inferSelect;
export type InsertExternalCertificateFile = typeof externalCertificateFilesTable.$inferInsert;
