CREATE TABLE IF NOT EXISTS "plans" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "key" varchar(32) NOT NULL,
  "name" varchar(80) NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "limits" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "limits_status" varchar(32) DEFAULT 'pending' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "plans_key_unique" ON "plans" USING btree ("key");
