-- Original 22 Replit production tables. CREATE IF NOT EXISTS so a live pg_dump
-- can be imported first with zero schema mismatch.

CREATE TABLE IF NOT EXISTS "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"role" text DEFAULT 'trainee' NOT NULL,
	"archived_at" timestamp,
	"manages_carers" boolean DEFAULT false NOT NULL,
	"job_title" text,
	"department" text,
	"avatar_url" text,
	"phone" text,
	"date_of_birth" date,
	"address" text,
	"hire_date" date,
	"ni_number" text,
	"region" text,
	"repl_id" text,
	"pin_hash" text,
	"requires_pin_change" boolean DEFAULT true NOT NULL,
	"email_notifications" boolean DEFAULT true NOT NULL,
	"login_failed_attempts" integer DEFAULT 0 NOT NULL,
	"login_locked_until" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_repl_id_unique" UNIQUE("repl_id")
);

CREATE TABLE IF NOT EXISTS "sessions" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expire" timestamp NOT NULL
);

CREATE TABLE IF NOT EXISTS "courses" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"audience" text DEFAULT 'all' NOT NULL,
	"seed_key" text,
	"delivery_mode" text DEFAULT 'online' NOT NULL,
	"requires_competency" boolean DEFAULT false NOT NULL,
	"external_url" text,
	"duration_minutes" integer DEFAULT 30 NOT NULL,
	"renewal_months" integer,
	"thumbnail_url" text,
	"due_date" timestamp,
	"client_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "courses_seed_key_unique" UNIQUE("seed_key")
);

CREATE TABLE IF NOT EXISTS "lessons" (
	"id" serial PRIMARY KEY NOT NULL,
	"course_id" integer NOT NULL,
	"title" text NOT NULL,
	"content" text,
	"content_type" text DEFAULT 'text' NOT NULL,
	"video_url" text,
	"order_index" integer DEFAULT 0 NOT NULL,
	"duration_minutes" integer,
	"workbook" text,
	"lesson_questions" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "quizzes" (
	"id" serial PRIMARY KEY NOT NULL,
	"course_id" integer NOT NULL,
	"passing_score" integer DEFAULT 70 NOT NULL,
	"questions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "quizzes_course_id_unique" UNIQUE("course_id")
);

CREATE TABLE IF NOT EXISTS "progress" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"course_id" integer NOT NULL,
	"status" text DEFAULT 'not_started' NOT NULL,
	"progress_percent" integer DEFAULT 0 NOT NULL,
	"last_lesson_id" integer,
	"quiz_score" integer,
	"completed_at" timestamp,
	"renewal_date" timestamp,
	"completion_source" text,
	"external_evidence" text,
	"external_recorded_by" integer,
	"external_recorded_at" timestamp,
	"competency_confirmed_at" timestamp,
	"competency_expires_at" timestamp,
	"competency_evidence" text,
	"competency_recorded_by" integer,
	"completed_workbook_lessons" jsonb DEFAULT '{}'::jsonb,
	"completed_lesson_checks" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "progress_user_course" UNIQUE("user_id","course_id")
);

CREATE TABLE IF NOT EXISTS "competency_assessment_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"progress_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"course_id" integer NOT NULL,
	"action" text NOT NULL,
	"assessed_at" timestamp,
	"review_date" timestamp,
	"evidence" text,
	"withdrawal_reason" text,
	"recorded_by" integer,
	"recorded_at" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "quiz_retake_flags" (
	"id" serial PRIMARY KEY NOT NULL,
	"progress_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"course_id" integer NOT NULL,
	"reason" text NOT NULL,
	"flagged_at" timestamp DEFAULT now() NOT NULL,
	"original_quiz_score" integer,
	"original_completed_at" timestamp,
	"original_renewal_date" timestamp,
	"original_completion_source" text,
	"cleared_at" timestamp,
	"retake_quiz_score" integer,
	"signed_off_by" text,
	"signed_off_by_user_id" integer,
	"sign_off_note" text,
	CONSTRAINT "quiz_retake_flags_progress_id_unique" UNIQUE("progress_id")
);

CREATE TABLE IF NOT EXISTS "quiz_repair_runs" (
	"course_title" text PRIMARY KEY NOT NULL,
	"course_id" integer NOT NULL,
	"repaired_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "clients" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"date_of_birth" text,
	"notes" text,
	"staleness_threshold_days" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "client_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"document_type" text NOT NULL,
	"label" text NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "document_versions" (
	"id" serial PRIMARY KEY NOT NULL,
	"document_id" integer NOT NULL,
	"client_id" integer NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"label" text NOT NULL,
	"saved_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "client_staff_assignments" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "client_staff_unique" UNIQUE("client_id","user_id")
);

CREATE TABLE IF NOT EXISTS "notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"read" boolean DEFAULT false NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "announcements" (
	"id" serial PRIMARY KEY NOT NULL,
	"sender_id" integer NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"recipient_count" integer NOT NULL,
	"recipient_ids" integer[] DEFAULT ARRAY[]::integer[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "organization_settings" (
	"id" integer PRIMARY KEY NOT NULL,
	"max_document_versions" integer DEFAULT 50 NOT NULL,
	"expiry_reminder_days" integer DEFAULT 30 NOT NULL,
	"real_staff_seeded_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "organization_settings_id_one" CHECK ("organization_settings"."id" = 1),
	CONSTRAINT "organization_settings_max_document_versions_range" CHECK ("organization_settings"."max_document_versions" BETWEEN 1 AND 2147483647),
	CONSTRAINT "organization_settings_expiry_reminder_days_range" CHECK ("organization_settings"."expiry_reminder_days" BETWEEN 1 AND 365)
);

CREATE TABLE IF NOT EXISTS "course_topic_mappings" (
	"id" serial PRIMARY KEY NOT NULL,
	"course_id" integer NOT NULL,
	"topic_id" text NOT NULL,
	"coverage" text DEFAULT 'partial' NOT NULL,
	"evidence" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"reviewed_hash" text,
	"reviewed_by" integer,
	"reviewed_at" timestamp,
	CONSTRAINT "course_topic_unique" UNIQUE("course_id","topic_id")
);

CREATE TABLE IF NOT EXISTS "bulk_completion_declarations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"completed_on" text NOT NULL,
	"note" text NOT NULL,
	"recorded_by" integer NOT NULL,
	"recorded_at" timestamp DEFAULT now() NOT NULL,
	"entries" jsonb NOT NULL,
	"reversed_at" timestamp,
	"reversed_by" integer,
	"reversal_reason" text,
	"reversed_course_ids" jsonb DEFAULT '[]'::jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS "certificate_issue_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"staff_user_id" integer NOT NULL,
	"course_id" integer NOT NULL,
	"issued_by_user_id" integer NOT NULL,
	"certificate_type" text DEFAULT 'knowledge_pdf' NOT NULL,
	"quiz_score" integer,
	"completed_at" timestamp,
	"issued_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "external_certificate_files" (
	"id" serial PRIMARY KEY NOT NULL,
	"progress_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"course_id" integer NOT NULL,
	"file_name" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"object_path" text NOT NULL,
	"uploaded_by_user_id" integer NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"conversation_id" integer NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "bulk_completion_declarations_user_id_idx" ON "bulk_completion_declarations" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "competency_assessment_history_progress_id_id_idx" ON "competency_assessment_history" USING btree ("progress_id","id");
CREATE INDEX IF NOT EXISTS "quiz_retake_flags_user_course_idx" ON "quiz_retake_flags" USING btree ("user_id","course_id");
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "sessions" USING btree ("expire");

DO $$ BEGIN
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "announcements" ADD CONSTRAINT "announcements_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "course_topic_mappings" ADD CONSTRAINT "course_topic_mappings_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
