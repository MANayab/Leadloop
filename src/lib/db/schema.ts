import {
  boolean,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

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

// Better Auth core and Organization plugin tables are generated from the pinned config.
export * from "./auth-schema";
