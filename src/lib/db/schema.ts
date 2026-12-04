import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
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
    check(
      "leads_status_check",
      sql`${table.status} in ('new','contacted','quoted','won','lost')`,
    ),
    check(
      "leads_source_check",
      sql`${table.source} is null or ${table.source} in ('whatsapp','call','walk_in','referral','social','website','other')`,
    ),
    check(
      "leads_estimated_value_check",
      sql`${table.estimatedValue} is null or ${table.estimatedValue} >= 0`,
    ),
    index("leads_organization_phone_normalized_idx").on(
      table.organizationId,
      table.phoneNormalized,
    ),
    index("leads_organization_created_idx").on(
      table.organizationId,
      table.createdAt,
      table.id,
    ),
    index("leads_organization_status_created_idx").on(
      table.organizationId,
      table.status,
      table.createdAt,
    ),
  ],
);

export * from "./auth-schema";
