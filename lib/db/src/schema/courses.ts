import { pgTable, serial, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const coursesTable = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  status: text("status").notNull().default("draft"),
  audience: text("audience").notNull().default("all"),
  seedKey: text("seed_key").unique(),
  deliveryMode: text("delivery_mode").notNull().default("online"),
  requiresCompetency: boolean("requires_competency").notNull().default(false),
  externalUrl: text("external_url"),
  durationMinutes: integer("duration_minutes").notNull().default(30),
  renewalMonths: integer("renewal_months"),
  thumbnailUrl: text("thumbnail_url"),
  dueDate: timestamp("due_date"),
  clientId: integer("client_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCourseSchema = createInsertSchema(coursesTable).omit({ id: true, createdAt: true });
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Course = typeof coursesTable.$inferSelect;
