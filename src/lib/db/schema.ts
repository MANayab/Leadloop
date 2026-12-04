import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { member, organization, user } from "./auth-schema";

export type PlanLimits = Record<string, unknown>;

export const plans = pgTable(
  "plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: varchar("key", { length: 32 }).notNull(),
    name: varchar("name", { length: 80 }).notNull(),
    description: text("description").notNull().default(""),
    limits: jsonb("limits").$type<PlanLimits>().notNull().default({}),
    limitsStatus: varchar("limits_status", { length: 32 }).notNull().default("pending"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("plans_key_unique").on(table.key)],
);

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    phone: text("phone"),
    phoneNormalized: varchar("phone_normalized", { length: 16 }),
    email: text("email"),
    source: varchar("source", { length: 24 }),
    serviceInterest: text("service_interest"),
    estimatedValue: bigint("estimated_value", { mode: "number" }),
    notes: text("notes"),
    status: varchar("status", { length: 16 }).notNull().default("new"),
    assignedTo: uuid("assigned_to").references(() => member.id, { onDelete: "set null" }),
    lostReason: text("lost_reason"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (table) => [
    check("leads_status_check", sql`${table.status} in ('new','contacted','quoted','won','lost')`),
    check(
      "leads_source_check",
      sql`${table.source} is null or ${table.source} in ('whatsapp','call','walk_in','referral','social','website','other')`,
    ),
    check(
      "leads_estimated_value_check",
      sql`${table.estimatedValue} is null or ${table.estimatedValue} >= 0`,
    ),
    uniqueIndex("leads_organization_id_id_unique").on(table.organizationId, table.id),
    index("leads_organization_phone_normalized_idx").on(
      table.organizationId,
      table.phoneNormalized,
    ),
    index("leads_organization_created_idx").on(table.organizationId, table.createdAt, table.id),
    index("leads_organization_status_created_idx").on(
      table.organizationId,
      table.status,
      table.createdAt,
    ),
  ],
);

export const followups = pgTable(
  "followups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    leadId: uuid("lead_id").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    channel: varchar("channel", { length: 16 }).notNull().default("other"),
    status: varchar("status", { length: 16 }).notNull().default("open"),
    assignedTo: uuid("assigned_to").references(() => member.id, { onDelete: "set null" }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    completedBy: uuid("completed_by").references(() => user.id, { onDelete: "restrict" }),
    completedNote: text("completed_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "followups_organization_lead_fk",
      columns: [table.organizationId, table.leadId],
      foreignColumns: [leads.organizationId, leads.id],
    }).onDelete("cascade"),
    check("followups_title_length_check", sql`char_length(${table.title}) between 1 and 200`),
    check("followups_channel_check", sql`${table.channel} in ('call','whatsapp','visit','other')`),
    check("followups_status_check", sql`${table.status} in ('open','done','cancelled')`),
    check(
      "followups_completion_check",
      sql`(${table.status} = 'done' and ${table.completedAt} is not null and ${table.completedBy} is not null) or (${table.status} <> 'done' and ${table.completedAt} is null and ${table.completedBy} is null)`,
    ),
    uniqueIndex("followups_one_open_per_lead_unique")
      .on(table.organizationId, table.leadId)
      .where(sql`${table.status} = 'open'`),
    index("followups_organization_due_idx").on(table.organizationId, table.dueAt, table.id),
    index("followups_organization_assignee_due_idx").on(
      table.organizationId,
      table.assignedTo,
      table.dueAt,
    ),
    index("followups_organization_lead_history_idx").on(
      table.organizationId,
      table.leadId,
      table.createdAt,
    ),
  ],
);

export const quotations = pgTable(
  "quotations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    leadId: uuid("lead_id").notNull(),
    quoteNumber: varchar("quote_number", { length: 32 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("INR"),
    status: varchar("status", { length: 16 }).notNull().default("draft"),
    issueDate: date("issue_date").notNull(),
    validUntil: date("valid_until"),
    subtotalPaise: bigint("subtotal_paise", { mode: "bigint" }).notNull(),
    discountPaise: bigint("discount_paise", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    taxRateBps: integer("tax_rate_bps").notNull().default(0),
    taxPaise: bigint("tax_paise", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    totalPaise: bigint("total_paise", { mode: "bigint" }).notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "quotations_organization_lead_fk",
      columns: [table.organizationId, table.leadId],
      foreignColumns: [leads.organizationId, leads.id],
    }).onDelete("restrict"),
    check("quotations_currency_check", sql`${table.currency} = 'INR'`),
    check(
      "quotations_status_check",
      sql`${table.status} in ('draft','sent','accepted','rejected')`,
    ),
    check(
      "quotations_validity_check",
      sql`${table.validUntil} is null or ${table.validUntil} >= ${table.issueDate}`,
    ),
    check("quotations_tax_rate_check", sql`${table.taxRateBps} between 0 and 10000`),
    check(
      "quotations_totals_check",
      sql`${table.subtotalPaise} >= 0 and ${table.discountPaise} between 0 and ${table.subtotalPaise} and ${table.taxPaise} >= 0 and ${table.totalPaise} = ${table.subtotalPaise} - ${table.discountPaise} + ${table.taxPaise}`,
    ),
    check(
      "quotations_status_timestamps_check",
      sql`(${table.status} = 'draft' and ${table.sentAt} is null and ${table.acceptedAt} is null and ${table.rejectedAt} is null) or (${table.status} = 'sent' and ${table.sentAt} is not null and ${table.acceptedAt} is null and ${table.rejectedAt} is null) or (${table.status} = 'accepted' and ${table.sentAt} is not null and ${table.acceptedAt} is not null and ${table.rejectedAt} is null) or (${table.status} = 'rejected' and ${table.sentAt} is not null and ${table.acceptedAt} is null and ${table.rejectedAt} is not null)`,
    ),
    uniqueIndex("quotations_organization_id_id_unique").on(table.organizationId, table.id),
    uniqueIndex("quotations_organization_number_unique").on(
      table.organizationId,
      table.quoteNumber,
    ),
    index("quotations_organization_lead_created_idx").on(
      table.organizationId,
      table.leadId,
      table.createdAt,
    ),
  ],
);

export const quotationItems = pgTable(
  "quotation_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    quotationId: uuid("quotation_id").notNull(),
    description: varchar("description", { length: 200 }).notNull(),
    quantity: integer("quantity").notNull(),
    unitPricePaise: bigint("unit_price_paise", { mode: "bigint" }).notNull(),
    lineTotalPaise: bigint("line_total_paise", { mode: "bigint" }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    foreignKey({
      name: "quotation_items_organization_quotation_fk",
      columns: [table.organizationId, table.quotationId],
      foreignColumns: [quotations.organizationId, quotations.id],
    }).onDelete("cascade"),
    check(
      "quotation_items_description_check",
      sql`char_length(trim(${table.description})) between 1 and 200`,
    ),
    check("quotation_items_quantity_check", sql`${table.quantity} between 1 and 10000`),
    check(
      "quotation_items_money_check",
      sql`${table.unitPricePaise} >= 0 and ${table.lineTotalPaise} = ${table.quantity} * ${table.unitPricePaise}`,
    ),
    index("quotation_items_organization_quote_order_idx").on(
      table.organizationId,
      table.quotationId,
      table.sortOrder,
    ),
  ],
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    leadId: uuid("lead_id").notNull(),
    quotationId: uuid("quotation_id"),
    invoiceNumber: varchar("invoice_number", { length: 32 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("INR"),
    status: varchar("status", { length: 12 }).notNull().default("open"),
    issueDate: date("issue_date").notNull(),
    dueDate: date("due_date").notNull(),
    subtotalPaise: bigint("subtotal_paise", { mode: "bigint" }).notNull(),
    discountPaise: bigint("discount_paise", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    taxRateBps: integer("tax_rate_bps").notNull().default(0),
    taxPaise: bigint("tax_paise", { mode: "bigint" })
      .notNull()
      .default(sql`0`),
    totalPaise: bigint("total_paise", { mode: "bigint" }).notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    voidedBy: uuid("voided_by").references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "invoices_organization_lead_fk",
      columns: [table.organizationId, table.leadId],
      foreignColumns: [leads.organizationId, leads.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "invoices_organization_quotation_fk",
      columns: [table.organizationId, table.quotationId],
      foreignColumns: [quotations.organizationId, quotations.id],
    }).onDelete("restrict"),
    check("invoices_currency_check", sql`${table.currency} = 'INR'`),
    check("invoices_status_check", sql`${table.status} in ('open','void')`),
    check("invoices_due_date_check", sql`${table.dueDate} >= ${table.issueDate}`),
    check(
      "invoices_totals_check",
      sql`${table.subtotalPaise} >= 0 and ${table.discountPaise} between 0 and ${table.subtotalPaise} and ${table.taxPaise} >= 0 and ${table.totalPaise} = ${table.subtotalPaise} - ${table.discountPaise} + ${table.taxPaise}`,
    ),
    check(
      "invoices_void_timestamps_check",
      sql`(${table.status} = 'open' and ${table.voidedAt} is null and ${table.voidedBy} is null) or (${table.status} = 'void' and ${table.voidedAt} is not null and ${table.voidedBy} is not null)`,
    ),
    uniqueIndex("invoices_organization_id_id_unique").on(table.organizationId, table.id),
    uniqueIndex("invoices_organization_number_unique").on(
      table.organizationId,
      table.invoiceNumber,
    ),
    uniqueIndex("invoices_one_per_quotation_unique")
      .on(table.organizationId, table.quotationId)
      .where(sql`${table.quotationId} is not null`),
    index("invoices_organization_lead_created_idx").on(
      table.organizationId,
      table.leadId,
      table.createdAt,
    ),
  ],
);

export const invoiceItems = pgTable(
  "invoice_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    invoiceId: uuid("invoice_id").notNull(),
    description: varchar("description", { length: 200 }).notNull(),
    quantity: integer("quantity").notNull(),
    unitPricePaise: bigint("unit_price_paise", { mode: "bigint" }).notNull(),
    lineTotalPaise: bigint("line_total_paise", { mode: "bigint" }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    foreignKey({
      name: "invoice_items_organization_invoice_fk",
      columns: [table.organizationId, table.invoiceId],
      foreignColumns: [invoices.organizationId, invoices.id],
    }).onDelete("cascade"),
    check(
      "invoice_items_description_check",
      sql`char_length(trim(${table.description})) between 1 and 200`,
    ),
    check("invoice_items_quantity_check", sql`${table.quantity} between 1 and 10000`),
    check(
      "invoice_items_money_check",
      sql`${table.unitPricePaise} >= 0 and ${table.lineTotalPaise} = ${table.quantity} * ${table.unitPricePaise}`,
    ),
    index("invoice_items_organization_invoice_order_idx").on(
      table.organizationId,
      table.invoiceId,
      table.sortOrder,
    ),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    invoiceId: uuid("invoice_id").notNull(),
    amountPaise: bigint("amount_paise", { mode: "bigint" }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
    method: varchar("method", { length: 20 }).notNull(),
    reference: varchar("reference", { length: 120 }),
    idempotencyKey: uuid("idempotency_key").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "payments_organization_invoice_fk",
      columns: [table.organizationId, table.invoiceId],
      foreignColumns: [invoices.organizationId, invoices.id],
    }).onDelete("restrict"),
    check("payments_amount_check", sql`${table.amountPaise} > 0`),
    check(
      "payments_method_check",
      sql`${table.method} in ('cash','upi','bank_transfer','card','cheque','other')`,
    ),
    uniqueIndex("payments_organization_id_id_unique").on(table.organizationId, table.id),
    uniqueIndex("payments_organization_idempotency_unique").on(
      table.organizationId,
      table.idempotencyKey,
    ),
    index("payments_organization_invoice_paid_idx").on(
      table.organizationId,
      table.invoiceId,
      table.paidAt,
    ),
  ],
);

export * from "./auth-schema";

export const financialDocumentSequences = pgTable(
  "financial_document_sequences",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    documentType: varchar("document_type", { length: 12 }).notNull(),
    financialYearStart: integer("financial_year_start").notNull(),
    lastNumber: integer("last_number").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "financial_document_sequences_type_check",
      sql`${table.documentType} in ('quotation','invoice')`,
    ),
    check("financial_document_sequences_number_check", sql`${table.lastNumber} between 0 and 10000`),
    uniqueIndex("financial_document_sequences_scope_unique").on(
      table.organizationId,
      table.documentType,
      table.financialYearStart,
    ),
  ],
);

export const paymentReversals = pgTable(
  "payment_reversals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    paymentId: uuid("payment_id").notNull(),
    amountPaise: bigint("amount_paise", { mode: "bigint" }).notNull(),
    reason: varchar("reason", { length: 500 }).notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      name: "payment_reversals_organization_payment_fk",
      columns: [table.organizationId, table.paymentId],
      foreignColumns: [payments.organizationId, payments.id],
    }).onDelete("restrict"),
    check("payment_reversals_amount_check", sql`${table.amountPaise} > 0`),
    check(
      "payment_reversals_reason_check",
      sql`char_length(trim(${table.reason})) between 1 and 500`,
    ),
    index("payment_reversals_organization_payment_idx").on(
      table.organizationId,
      table.paymentId,
      table.createdAt,
    ),
  ],
);

export const financialAuditEvents = pgTable(
  "financial_audit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "restrict" }),
    actorUserId: uuid("actor_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    eventType: varchar("event_type", { length: 40 }).notNull(),
    entityType: varchar("entity_type", { length: 24 }).notNull(),
    entityId: uuid("entity_id").notNull(),
    details: jsonb("details").$type<Record<string, string | number>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("financial_audit_events_organization_created_idx").on(
      table.organizationId,
      table.createdAt,
      table.id,
    ),
    index("financial_audit_events_entity_idx").on(
      table.organizationId,
      table.entityType,
      table.entityId,
      table.createdAt,
    ),
  ],
);
