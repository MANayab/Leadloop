ALTER TABLE "organization"
  ADD COLUMN "time_zone" text DEFAULT 'Asia/Kolkata' NOT NULL;
--> statement-breakpoint
ALTER TABLE "payments"
  ADD COLUMN "idempotency_key" uuid;
--> statement-breakpoint
UPDATE "payments" SET "idempotency_key" = "id" WHERE "idempotency_key" IS NULL;
--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "idempotency_key" SET NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "payments_organization_id_id_unique" ON "payments" ("organization_id", "id");
--> statement-breakpoint
CREATE UNIQUE INDEX "payments_organization_idempotency_unique" ON "payments" ("organization_id", "idempotency_key");
--> statement-breakpoint
CREATE TABLE "financial_document_sequences" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "document_type" varchar(12) NOT NULL,
  "financial_year_start" integer NOT NULL,
  "last_number" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "financial_document_sequences_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE,
  CONSTRAINT "financial_document_sequences_type_check" CHECK ("document_type" in ('quotation','invoice')),
  -- 10000 is a transient overflow sentinel; the DAL rejects it and rolls back the transaction.
  CONSTRAINT "financial_document_sequences_number_check" CHECK ("last_number" between 0 and 10000)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "financial_document_sequences_scope_unique"
  ON "financial_document_sequences" ("organization_id", "document_type", "financial_year_start");
--> statement-breakpoint
CREATE TABLE "payment_reversals" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "payment_id" uuid NOT NULL,
  "amount_paise" bigint NOT NULL,
  "reason" varchar(500) NOT NULL,
  "created_by" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "payment_reversals_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE,
  CONSTRAINT "payment_reversals_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT,
  CONSTRAINT "payment_reversals_organization_payment_fk" FOREIGN KEY ("organization_id","payment_id") REFERENCES "payments"("organization_id","id") ON DELETE RESTRICT,
  CONSTRAINT "payment_reversals_amount_check" CHECK ("amount_paise" > 0),
  CONSTRAINT "payment_reversals_reason_check" CHECK (char_length(trim("reason")) between 1 and 500)
);
--> statement-breakpoint
CREATE INDEX "payment_reversals_organization_payment_idx"
  ON "payment_reversals" ("organization_id", "payment_id", "created_at");
--> statement-breakpoint
CREATE TABLE "financial_audit_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "actor_user_id" uuid NOT NULL,
  "event_type" varchar(40) NOT NULL,
  "entity_type" varchar(24) NOT NULL,
  "entity_id" uuid NOT NULL,
  "details" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "financial_audit_events_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE RESTRICT,
  CONSTRAINT "financial_audit_events_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "user"("id") ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE INDEX "financial_audit_events_organization_created_idx"
  ON "financial_audit_events" ("organization_id", "created_at", "id");
--> statement-breakpoint
CREATE INDEX "financial_audit_events_entity_idx"
  ON "financial_audit_events" ("organization_id", "entity_type", "entity_id", "created_at");
--> statement-breakpoint
CREATE FUNCTION "reject_financial_append_only_mutation"() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'append-only financial records cannot be updated or deleted';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "financial_audit_events_append_only"
  BEFORE UPDATE OR DELETE ON "financial_audit_events"
  FOR EACH ROW EXECUTE FUNCTION "reject_financial_append_only_mutation"();
--> statement-breakpoint
CREATE TRIGGER "payment_reversals_append_only"
  BEFORE UPDATE OR DELETE ON "payment_reversals"
  FOR EACH ROW EXECUTE FUNCTION "reject_financial_append_only_mutation"();
