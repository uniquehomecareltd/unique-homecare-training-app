-- One-time reopen of owner setup. Safe to re-run: the flag makes it a no-op
-- after the first successful clear, including after Michelle sets her PIN.

ALTER TABLE "owner_setup_state"
	ADD COLUMN IF NOT EXISTS "reopen_once_at" timestamp;

DO $$
BEGIN
	IF EXISTS (
		SELECT 1 FROM "owner_setup_state"
		WHERE "id" = 1 AND "reopen_once_at" IS NULL
	) THEN
		UPDATE "owner_setup_state"
		SET "completed_at" = NULL,
			"reopen_once_at" = now()
		WHERE "id" = 1
			AND "reopen_once_at" IS NULL;

		INSERT INTO "owner_setup_audit" ("viewer_sub", "outcome", "owner_user_id")
		VALUES (NULL, 'reopened_once_for_owner', NULL);
	END IF;
END $$;
