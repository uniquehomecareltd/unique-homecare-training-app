-- Temporary Replit import guard. Additive only.

CREATE TABLE IF NOT EXISTS "import_replit_state" (
	"id" integer PRIMARY KEY NOT NULL,
	"completed_at" timestamp,
	CONSTRAINT "import_replit_state_id_one" CHECK ("id" = 1)
);

INSERT INTO "import_replit_state" ("id", "completed_at")
VALUES (1, NULL)
ON CONFLICT ("id") DO NOTHING;

CREATE TABLE IF NOT EXISTS "import_replit_failures" (
	"id" serial PRIMARY KEY NOT NULL,
	"ip" text NOT NULL,
	"failed_at" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "import_replit_failures_ip_failed_at_idx"
	ON "import_replit_failures" ("ip", "failed_at");

CREATE TABLE IF NOT EXISTS "import_replit_audit" (
	"id" serial PRIMARY KEY NOT NULL,
	"called_at" timestamp NOT NULL DEFAULT now(),
	"method" text NOT NULL,
	"path" text NOT NULL,
	"dry_run" boolean,
	"status_code" integer NOT NULL,
	"outcome" text NOT NULL,
	"counts" jsonb
);
