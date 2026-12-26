import { pgTable, serial, text, timestamp, integer, date, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("trainee"),
  archivedAt: timestamp("archived_at"),
  managesCarers: boolean("manages_carers").notNull().default(false),
  jobTitle: text("job_title"),
  department: text("department"),
  avatarUrl: text("avatar_url"),
  phone: text("phone"),
  dateOfBirth: date("date_of_birth"),
  address: text("address"),
  hireDate: date("hire_date"),
  niNumber: text("ni_number"),
  region: text("region"),
  replId: text("repl_id").unique(),
  pinHash: text("pin_hash"),
  requiresPinChange: boolean("requires_pin_change").notNull().default(true),
  emailNotifications: boolean("email_notifications").notNull().default(true),
  loginFailedAttempts: integer("login_failed_attempts").notNull().default(0),
  loginLockedUntil: timestamp("login_locked_until"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
