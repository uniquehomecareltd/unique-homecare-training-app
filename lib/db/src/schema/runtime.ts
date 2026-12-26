import { integer, jsonb, pgTable, serial, text, timestamp, customType } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const appSecretsTable = pgTable("app_secrets", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userCredentialsTable = pgTable("user_credentials", {
  userId: integer("user_id").primaryKey(),
  passwordHash: text("password_hash").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const passwordInvitesTable = pgTable("password_invites", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  createdByUserId: integer("created_by_user_id"),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const uploadedObjectsTable = pgTable("uploaded_objects", {
  objectPath: text("object_path").primaryKey(),
  contentType: text("content_type"),
  sizeBytes: integer("size_bytes"),
  data: bytea("data").notNull(),
  aclPolicy: jsonb("acl_policy"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type AppSecret = typeof appSecretsTable.$inferSelect;
export type UserCredential = typeof userCredentialsTable.$inferSelect;
export type PasswordInvite = typeof passwordInvitesTable.$inferSelect;
export type UploadedObject = typeof uploadedObjectsTable.$inferSelect;
