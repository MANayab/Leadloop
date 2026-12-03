import { afterAll, describe, expect, it, vi } from "vitest";\n\nvi.mock("server-only", () => ({}));
import { sql } from "drizzle-orm";

import { closeDatabaseConnection, getDb } from "../../src/lib/db";
import { seedPlans } from "../../src/lib/db/seed";
import { plans } from "../../src/lib/db/schema";\nimport { GET } from "../../src/app/api/health/route";

const databaseAvailable = Boolean(process.env.DATABASE_URL);

describe.skipIf(!databaseAvailable)("PostgreSQL database foundation", () => {
  afterAll(async () => {
    await closeDatabaseConnection();
  });

  it("returns a healthy response when the migrated database is reachable", async () => {\n    const response = await GET();\n\n    expect(response.status).toBe(200);\n    await expect(response.json()).resolves.toEqual({ status: "ok" });\n  });\n\n  it("exposes the plans table after the clean-database migration step", async () => {
    const result = await getDb().execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' and table_name = 'plans'`,
    );

    expect(result.rows).toHaveLength(1);
  });

  it("seeds Free and Pro plans idempotently without approving limits", async () => {
    await seedPlans();
    await seedPlans();

    const rows = await getDb().select().from(plans);
    expect(rows.map((row) => row.key).sort()).toEqual(["free", "pro"]);
    expect(rows.every((row) => row.limitsStatus === "pending" && Object.keys(row.limits).length === 0)).toBe(
      true,
    );
  });

  it("enforces unique plan keys", async () => {
    await expect(
      getDb().insert(plans).values({
        key: "free",
        name: "Duplicate Free",
      }),
    ).rejects.toThrow();
  });
});
