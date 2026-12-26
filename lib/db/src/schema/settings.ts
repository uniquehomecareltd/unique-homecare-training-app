import { sql } from "drizzle-orm";
import { check, integer, pgTable, timestamp } from "drizzle-orm/pg-core";

export const organizationSettingsTable = pgTable(
  "organization_settings",
  {
    id: integer("id").primaryKey(),
    maxDocumentVersions: integer("max_document_versions").notNull().default(50),
    expiryReminderDays: integer("expiry_reminder_days").notNull().default(30),
    realStaffSeededAt: timestamp("real_staff_seeded_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    check("organization_settings_id_one", sql`${table.id} = 1`),
    check(
      "organization_settings_max_document_versions_range",
      sql`${table.maxDocumentVersions} BETWEEN 1 AND 2147483647`,
    ),
    check(
      "organization_settings_expiry_reminder_days_range",
      sql`${table.expiryReminderDays} BETWEEN 1 AND 365`,
    ),
  ],
);

export type OrganizationSettings = typeof organizationSettingsTable.$inferSelect;