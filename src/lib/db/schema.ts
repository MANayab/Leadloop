import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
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
    check(
      "followups_channel_check",
      sql`${table.channel} in ('call','whatsapp','visit','other')`,
    ),
    check(
      "followups_status_check",
      sql`${table.status} in ('open','done','cancelled')`,
    ),
    check(
      "followups_completion_check",
      sql`(${table.status} = 'done' and ${table.completedAt} is not null and ${table.completedBy} is not null) or (${table.status} <> 'done' and ${table.completedAt} is null and ${table.completedBy} is null)`,
    ),
    uniqueIndex("followups_one_open_per_lead_unique")
      .on(table.organizationId, table.leadId)
      .where(sql`${table.status} = 'open'`),
    index("followups_organization_due_idx").on(
      table.organizationId,
      table.dueAt,
      table.id,
    ),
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

export * from "./auth-schema";
