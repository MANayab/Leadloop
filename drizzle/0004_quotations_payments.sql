CREATE TABLE "quotations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "lead_id" uuid NOT NULL,
  "quote_number" varchar(32) NOT NULL,
  "currency" varchar(3) DEFAULT 'INR' NOT NULL,
  "status" varchar(16) DEFAULT 'draft' NOT NULL,
  "issue_date" date NOT NULL,
  "valid_until" date,
  "subtotal_paise" bigint NOT NULL,
  "discount_paise" bigint DEFAULT 0 NOT NULL,
  "tax_rate_bps" integer DEFAULT 0 NOT NULL,
  "tax_paise" bigint DEFAULT 0 NOT NULL,
  "total_paise" bigint NOT NULL,
  "created_by" uuid NOT NULL,
  "sent_at" timestamp with time zone,
  "accepted_at" timestamp with time zone,
  "rejected_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "quotations_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE,
  CONSTRAINT "quotations_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT,
  CONSTRAINT "quotations_organization_lead_fk" FOREIGN KEY ("organization_id","lead_id") REFERENCES "leads"("organization_id","id") ON DELETE RESTRICT,
  CONSTRAINT "quotations_currency_check" CHECK ("quotations"."currency" = 'INR'),
  CONSTRAINT "quotations_status_check" CHECK ("quotations"."status" in ('draft','sent','accepted','rejected')),
  CONSTRAINT "quotations_validity_check" CHECK ("quotations"."valid_until" is null or "quotations"."valid_until" >= "quotations"."issue_date"),
  CONSTRAINT "quotations_tax_rate_check" CHECK ("quotations"."tax_rate_bps" between 0 and 10000),
  CONSTRAINT "quotations_totals_check" CHECK ("quotations"."subtotal_paise" >= 0 and "quotations"."discount_paise" between 0 and "quotations"."subtotal_paise" and "quotations"."tax_paise" >= 0 and "quotations"."total_paise" = "quotations"."subtotal_paise" - "quotations"."discount_paise" + "quotations"."tax_paise"),
  CONSTRAINT "quotations_status_timestamps_check" CHECK (("quotations"."status" = 'draft' and "quotations"."sent_at" is null and "quotations"."accepted_at" is null and "quotations"."rejected_at" is null) or ("quotations"."status" = 'sent' and "quotations"."sent_at" is not null and "quotations"."accepted_at" is null and "quotations"."rejected_at" is null) or ("quotations"."status" = 'accepted' and "quotations"."sent_at" is not null and "quotations"."accepted_at" is not null and "quotations"."rejected_at" is null) or ("quotations"."status" = 'rejected' and "quotations"."sent_at" is not null and "quotations"."accepted_at" is null and "quotations"."rejected_at" is not null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "quotations_organization_id_id_unique" ON "quotations" USING btree ("organization_id","id");
--> statement-breakpoint
CREATE UNIQUE INDEX "quotations_organization_number_unique" ON "quotations" USING btree ("organization_id","quote_number");
--> statement-breakpoint
CREATE INDEX "quotations_organization_lead_created_idx" ON "quotations" USING btree ("organization_id","lead_id","created_at");
--> statement-breakpoint
CREATE TABLE "quotation_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "quotation_id" uuid NOT NULL,
  "description" varchar(200) NOT NULL,
  "quantity" integer NOT NULL,
  "unit_price_paise" bigint NOT NULL,
  "line_total_paise" bigint NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  CONSTRAINT "quotation_items_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE,
  CONSTRAINT "quotation_items_organization_quotation_fk" FOREIGN KEY ("organization_id","quotation_id") REFERENCES "quotations"("organization_id","id") ON DELETE CASCADE,
  CONSTRAINT "quotation_items_description_check" CHECK (char_length(trim("quotation_items"."description")) between 1 and 200),
  CONSTRAINT "quotation_items_quantity_check" CHECK ("quotation_items"."quantity" between 1 and 10000),
  CONSTRAINT "quotation_items_money_check" CHECK ("quotation_items"."unit_price_paise" >= 0 and "quotation_items"."line_total_paise" = "quotation_items"."quantity" * "quotation_items"."unit_price_paise")
);
--> statement-breakpoint
CREATE INDEX "quotation_items_organization_quote_order_idx" ON "quotation_items" USING btree ("organization_id","quotation_id","sort_order");
--> statement-breakpoint
CREATE TABLE "invoices" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "lead_id" uuid NOT NULL,
  "quotation_id" uuid,
  "invoice_number" varchar(32) NOT NULL,
  "currency" varchar(3) DEFAULT 'INR' NOT NULL,
  "status" varchar(12) DEFAULT 'open' NOT NULL,
  "issue_date" date NOT NULL,
  "due_date" date NOT NULL,
  "subtotal_paise" bigint NOT NULL,
  "discount_paise" bigint DEFAULT 0 NOT NULL,
  "tax_rate_bps" integer DEFAULT 0 NOT NULL,
  "tax_paise" bigint DEFAULT 0 NOT NULL,
  "total_paise" bigint NOT NULL,
  "created_by" uuid NOT NULL,
  "voided_at" timestamp with time zone,
  "voided_by" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "invoices_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE,
  CONSTRAINT "invoices_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT,
  CONSTRAINT "invoices_voided_by_user_id_fk" FOREIGN KEY ("voided_by") REFERENCES "user"("id") ON DELETE RESTRICT,
  CONSTRAINT "invoices_organization_lead_fk" FOREIGN KEY ("organization_id","lead_id") REFERENCES "leads"("organization_id","id") ON DELETE RESTRICT,
  CONSTRAINT "invoices_organization_quotation_fk" FOREIGN KEY ("organization_id","quotation_id") REFERENCES "quotations"("organization_id","id") ON DELETE RESTRICT,
  CONSTRAINT "invoices_currency_check" CHECK ("invoices"."currency" = 'INR'),
  CONSTRAINT "invoices_status_check" CHECK ("invoices"."status" in ('open','void')),
  CONSTRAINT "invoices_due_date_check" CHECK ("invoices"."due_date" >= "invoices"."issue_date"),
  CONSTRAINT "invoices_totals_check" CHECK ("invoices"."subtotal_paise" >= 0 and "invoices"."discount_paise" between 0 and "invoices"."subtotal_paise" and "invoices"."tax_paise" >= 0 and "invoices"."total_paise" = "invoices"."subtotal_paise" - "invoices"."discount_paise" + "invoices"."tax_paise"),
  CONSTRAINT "invoices_void_timestamps_check" CHECK (("invoices"."status" = 'open' and "invoices"."voided_at" is null and "invoices"."voided_by" is null) or ("invoices"."status" = 'void' and "invoices"."voided_at" is not null and "invoices"."voided_by" is not null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "invoices_organization_id_id_unique" ON "invoices" USING btree ("organization_id","id");
--> statement-breakpoint
CREATE UNIQUE INDEX "invoices_organization_number_unique" ON "invoices" USING btree ("organization_id","invoice_number");
--> statement-breakpoint
CREATE UNIQUE INDEX "invoices_one_per_quotation_unique" ON "invoices" USING btree ("organization_id","quotation_id") WHERE "quotation_id" is not null;
--> statement-breakpoint
CREATE INDEX "invoices_organization_lead_created_idx" ON "invoices" USING btree ("organization_id","lead_id","created_at");
--> statement-breakpoint
CREATE TABLE "invoice_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "invoice_id" uuid NOT NULL,
  "description" varchar(200) NOT NULL,
  "quantity" integer NOT NULL,
  "unit_price_paise" bigint NOT NULL,
  "line_total_paise" bigint NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  CONSTRAINT "invoice_items_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE,
  CONSTRAINT "invoice_items_organization_invoice_fk" FOREIGN KEY ("organization_id","invoice_id") REFERENCES "invoices"("organization_id","id") ON DELETE CASCADE,
  CONSTRAINT "invoice_items_description_check" CHECK (char_length(trim("invoice_items"."description")) between 1 and 200),
  CONSTRAINT "invoice_items_quantity_check" CHECK ("invoice_items"."quantity" between 1 and 10000),
  CONSTRAINT "invoice_items_money_check" CHECK ("invoice_items"."unit_price_paise" >= 0 and "invoice_items"."line_total_paise" = "invoice_items"."quantity" * "invoice_items"."unit_price_paise")
);
--> statement-breakpoint
CREATE INDEX "invoice_items_organization_invoice_order_idx" ON "invoice_items" USING btree ("organization_id","invoice_id","sort_order");
--> statement-breakpoint
CREATE TABLE "payments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "invoice_id" uuid NOT NULL,
  "amount_paise" bigint NOT NULL,
  "paid_at" timestamp with time zone DEFAULT now() NOT NULL,
  "method" varchar(20) NOT NULL,
  "reference" varchar(120),
  "created_by" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "payments_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE,
  CONSTRAINT "payments_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE RESTRICT,
  CONSTRAINT "payments_organization_invoice_fk" FOREIGN KEY ("organization_id","invoice_id") REFERENCES "invoices"("organization_id","id") ON DELETE RESTRICT,
  CONSTRAINT "payments_amount_check" CHECK ("payments"."amount_paise" > 0),
  CONSTRAINT "payments_method_check" CHECK ("payments"."method" in ('cash','upi','bank_transfer','card','cheque','other'))
);
--> statement-breakpoint
CREATE INDEX "payments_organization_invoice_paid_idx" ON "payments" USING btree ("organization_id","invoice_id","paid_at");
