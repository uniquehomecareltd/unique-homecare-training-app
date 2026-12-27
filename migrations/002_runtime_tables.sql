-- Additive tables for Grok Build runtime. Original 22 tables are unchanged.

CREATE TABLE IF NOT EXISTS "app_secrets" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "user_credentials" (
	"user_id" integer PRIMARY KEY NOT NULL,
	"password_hash" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "password_invites" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"token_hash" text NOT NULL,
	"created_by_user_id" integer,
	"expires_at" timestamp NOT NULL,
	"used_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "password_invites_token_hash_unique" UNIQUE("token_hash")
);

CREATE TABLE IF NOT EXISTS "uploaded_objects" (
	"object_path" text PRIMARY KEY NOT NULL,
	"content_type" text,
	"size_bytes" integer,
	"data" bytea NOT NULL,
	"acl_policy" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
