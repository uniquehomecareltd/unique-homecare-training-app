import { pgTable, serial, text, integer, timestamp, boolean, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { coursesTable } from "./courses";

export const courseTopicMappingsTable = pgTable("course_topic_mappings", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").notNull().references(() => coursesTable.id, { onDelete: "cascade" }),
  topicId: text("topic_id").notNull(),
  coverage: text("coverage").notNull().default("partial"),
  evidence: text("evidence").notNull(),
  active: boolean("active").notNull().default(true),
  reviewedHash: text("reviewed_hash"),
  reviewedBy: integer("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
}, t => [unique("course_topic_unique").on(t.courseId, t.topicId)]);

export const insertCourseTopicMappingSchema = createInsertSchema(courseTopicMappingsTable).omit({ id: true });
export type InsertCourseTopicMapping = z.infer<typeof insertCourseTopicMappingSchema>;
export type CourseTopicMapping = typeof courseTopicMappingsTable.$inferSelect;
