-- Add certificate approval workflow columns (existing certificates remain 'issued')
ALTER TABLE "certificates"
  ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'issued' NOT NULL,
  ADD COLUMN IF NOT EXISTS "review_note" text,
  ADD COLUMN IF NOT EXISTS "reviewed_by" text REFERENCES "public"."user"("id") ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp,
  ADD COLUMN IF NOT EXISTS "requested_at" timestamp DEFAULT now() NOT NULL;

ALTER TABLE "certificates"
  ALTER COLUMN "status" SET DEFAULT 'pending_approval',
  ALTER COLUMN "issued_at" DROP NOT NULL,
  ALTER COLUMN "issued_at" DROP DEFAULT;

CREATE INDEX IF NOT EXISTS "certificates_status_idx" ON "certificates" ("status");
CREATE INDEX IF NOT EXISTS "certificates_reviewed_by_idx" ON "certificates" ("reviewed_by");

-- In-app notifications table for students, instructors, and admins
CREATE TABLE IF NOT EXISTS "notifications" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "public"."user"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "body" text NOT NULL,
  "type" text DEFAULT 'info' NOT NULL,
  "href" text,
  "is_read" boolean DEFAULT false NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "notifications_user_id_idx" ON "notifications" ("user_id");
CREATE INDEX IF NOT EXISTS "notifications_user_read_idx" ON "notifications" ("user_id", "is_read");

-- Enable RLS to match all other public tables (Drizzle owner role bypasses RLS; blocks accidental Data API exposure)
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;
