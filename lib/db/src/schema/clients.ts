import { pgTable, serial, text, timestamp, integer, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const clientsTable = pgTable("clients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  dateOfBirth: text("date_of_birth"),
  notes: text("notes"),
  stalenessThresholdDays: integer("staleness_threshold_days"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const clientDocumentsTable = pgTable("client_documents", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  documentType: text("document_type").notNull(),
  label: text("label").notNull(),
  content: text("content").notNull().default(""),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertClientSchema = createInsertSchema(clientsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clientsTable.$inferSelect;

export const insertClientDocumentSchema = createInsertSchema(clientDocumentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertClientDocument = z.infer<typeof insertClientDocumentSchema>;
export type ClientDocument = typeof clientDocumentsTable.$inferSelect;

export const documentVersionsTable = pgTable("document_versions", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").notNull(),
  clientId: integer("client_id").notNull(),
  content: text("content").notNull().default(""),
  label: text("label").notNull(),
  savedAt: timestamp("saved_at").defaultNow().notNull(),
});

export type DocumentVersion = typeof documentVersionsTable.$inferSelect;

export const clientStaffAssignmentsTable = pgTable(
  "client_staff_assignments",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id").notNull(),
    userId: integer("user_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [unique("client_staff_unique").on(t.clientId, t.userId)]
);

export type ClientStaffAssignment = typeof clientStaffAssignmentsTable.$inferSelect;
