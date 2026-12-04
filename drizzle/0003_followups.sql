CREATE UNIQUE INDEX "leads_organization_id_id_unique" ON "leads" USING btree ("organization_id","id");
--> statement-breakpoint
CREATE TABLE "followups" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "organization"("id") ON DELETE CASCADE,
  "lead_id" uuid NOT NULL,
  "due_at" timestamp with time zone NOT NULL,
  "title" varchar(200) NOT NULL,
  "channel" varchar(16) DEFAULT 'other' NOT NULL,
  "status" varchar(16) DEFAULT 'open' NOT NULL,
  "assigned_to" uuid REFERENCES "member"("id") ON DELETE SET NULL,
  "created_by" uuid NOT NULL REFERENCES "user"("id") ON DELETE RESTRICT,
  "completed_at" timestamp with time zone,
  "completed_by" uuid REFERENCES "user"("id") ON DELETE RESTRICT,
  "completed_note" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "followups_organization_lead_fk" FOREIGN KEY ("organization_id","lead_id") REFERENCES "leads"("organization_id","id") ON DELETE CASCADE,
  CONSTRAINT "followups_title_length_check" CHECK (char_length("title") between 1 and 200),
  CONSTRAINT "followups_channel_check" CHECK ("channel" in ('call','whatsapp','visit','other')),
  CONSTRAINT "followups_status_check" CHECK ("status" in ('open','done','cancelled')),
  CONSTRAINT "followups_completion_check" CHECK (("status" = 'done' and "completed_at" is not null and "completed_by" is not null) or ("status" <> 'done' and "completed_at" is null and "completed_by" is null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "followups_one_open_per_lead_unique" ON "followups" USING btree ("organization_id","lead_id") WHERE "status" = 'open';
--> statement-breakpoint
CREATE INDEX "followups_organization_due_idx" ON "followups" USING btree ("organization_id","due_at","id");
--> statement-breakpoint
CREATE INDEX "followups_organization_assignee_due_idx" ON "followups" USING btree ("organization_id","assigned_to","due_at");
--> statement-breakpoint
CREATE INDEX "followups_organization_lead_history_idx" ON "followups" USING btree ("organization_id","lead_id","created_at");
