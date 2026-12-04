CREATE TABLE "leads" (
"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid() NOT NULL,
"organization_id" uuid NOT NULL REFERENCES "organization"("id") ON DELETE CASCADE,
"name" varchar(120) NOT NULL,
"phone" text,
"phone_normalized" varchar(16),
"email" text,
"source" varchar(24),
"service_interest" text,
"estimated_value" bigint,
"notes" text,
"status" varchar(16) DEFAULT 'new' NOT NULL,
"assigned_to" uuid REFERENCES "member"("id") ON DELETE SET NULL,
"lost_reason" text,
"created_by" uuid NOT NULL REFERENCES "user"("id") ON DELETE RESTRICT,
"created_at" timestamp with time zone DEFAULT now() NOT NULL,
"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
"archived_at" timestamp with time zone,
CONSTRAINT "leads_status_check" CHECK ("status" IN ('new','contacted','quoted','won','lost')),
CONSTRAINT "leads_source_check" CHECK ("source" IS NULL OR "source" IN ('whatsapp','call','walk_in','referral','social','website','other')),
CONSTRAINT "leads_estimated_value_check" CHECK ("estimated_value" IS NULL OR "estimated_value" >= 0)
);
--> statement-breakpoint
CREATE INDEX "leads_organization_phone_normalized_idx" ON "leads" USING btree ("organization_id","phone_normalized");
--> statement-breakpoint
CREATE INDEX "leads_organization_created_idx" ON "leads" USING btree ("organization_id","created_at","id");
--> statement-breakpoint
CREATE INDEX "leads_organization_status_created_idx" ON "leads" USING btree ("organization_id","status","created_at");
