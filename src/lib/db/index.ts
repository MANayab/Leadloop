import "server-only";

import { sql } from "drizzle-orm";\nimport { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

let pool: Pool | undefined;
let database: NodePgDatabase<typeof schema> | undefined;

function getPool() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is required for database access.");
  }

  pool ??= new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 10_000,
  });

  return pool;
}

export function getDb() {
  database ??= drizzle(getPool(), { schema });
  return database;
}

export async function checkDatabaseConnection() {
  await getDb().execute(sql`select 1`);
}

export async function closeDatabaseConnection() {
  if (pool) {
    await pool.end();
    pool = undefined;
    database = undefined;
  }
}
