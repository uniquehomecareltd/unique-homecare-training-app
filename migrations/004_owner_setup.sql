-- One-time owner PIN setup. Additive only.

CREATE TABLE IF NOT EXISTS "owner_setup_state" (
	"id" integer PRIMARY KEY NOT NULL,
	"completed_at" timestamp,
	CONSTRAINT "owner_setup_state_id_one" CHECK ("id" = 1)
);

INSERT INTO "owner_setup_state" ("id", "completed_at")
VALUES (1, NULL)
ON CONFLICT ("id") DO NOTHING;

CREATE TABLE IF NOT EXISTS "owner_setup_audit" (
	"id" serial PRIMARY KEY NOT NULL,
	"called_at" timestamp NOT NULL DEFAULT now(),
	"viewer_sub" text,
	"outcome" text NOT NULL,
	"owner_user_id" integer
);
