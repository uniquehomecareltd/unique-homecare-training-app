-- Keep the owner staff record sign-in name exact. Does not change any PIN hash.

UPDATE "users"
SET "name" = 'Michelle Thompson',
	"role" = 'admin'
WHERE "archived_at" IS NULL
	AND lower("email") IN (
		'michelle29.mt@googlemail.com',
		'michelle.thompson@unique-homecare.co.uk'
	);
