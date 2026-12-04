import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("../../src/lib/auth/session", () => ({
  getActiveOrganizationContext: vi.fn(),
}));

import { and, eq, sql } from "drizzle-orm";

import { getActiveOrganizationContext } from "../../src/lib/auth/session";
import { closeDatabaseConnection, getDb } from "../../src/lib/db";
import { financialDocumentSequences, invoices, quotations } from "../../src/lib/db/schema";
import {
  acceptQuotation,
  createInvoiceFromQuotation,
  createQuotation,
  getInvoice,
  getQuotation,
  markQuotationSent,
} from "../../src/lib/finance/dal";

const mockContext = vi.mocked(getActiveOrganizationContext);
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is required for the financial document sequence upgrade test.",
  );
}

type MigrationJournal = {
  entries: Array<{ tag: string }>;
};

const scratchDatabaseName =
  \`leadloop_upgrade_\${process.pid}_\${randomUUID().replaceAll("-", "")}\`;
const scratchUrl = new URL(databaseUrl);
const maintenanceUrl = new URL(databaseUrl);
maintenanceUrl.pathname = "/postgres";

let adminClient: Client | undefined;
let scratchDatabaseCreated = false;

const ids = {
  userA: randomUUID(),
  userB: randomUUID(),
  orgA: randomUUID(),
  orgB: randomUUID(),
  memberA: randomUUID(),
  memberB: randomUUID(),
  leadA: randomUUID(),
  leadB: randomUUID(),
};

function authenticate(userId = ids.userA, organizationId = ids.orgA) {
  mockContext.mockResolvedValue({
    userId,
    organizationId,
    role: "owner",
  } as Awaited<ReturnType<typeof getActiveOrganizationContext>>);
}

async function executeMigration(client: Client, filename: string) {
  const migration = await readFile(
    new URL(\`../../drizzle/\${filename}\`, import.meta.url),
    "utf8",
  );

  for (const statement of migration.split("--> statement-breakpoint")) {
    if (statement.trim()) {
      await client.query(statement);
    }
  }
}

async function readMigrationFilenames() {
  const journalText = await readFile(
    new URL("../../drizzle/meta/_journal.json", import.meta.url),
    "utf8",
  );
  const journal = JSON.parse(journalText) as MigrationJournal;
  const filenames = journal.entries.map(({ tag }) => \`\${tag}.sql\`);

  if (
    filenames.length < 6 ||
    filenames.at(-1) !== "0005_m7_financial_hardening.sql"
  ) {
    throw new Error(
      "Expected 0005_m7_financial_hardening.sql to be the final journal entry.",
    );
  }

  return filenames;
}

async function seedHistoricalDocuments(client: Client) {
  await client.query(
    \`
      INSERT INTO "user" ("id", "name", "email")
      VALUES
        ($1, 'Upgrade User A', $2),
        ($3, 'Upgrade User B', $4)
    \`,
    [
      ids.userA,
      \`upgrade-a-\${ids.userA}@example.test\`,
      ids.userB,
      \`upgrade-b-\${ids.userB}@example.test\`,
    ],
  );

  await client.query(
    \`
      INSERT INTO "organization" ("id", "name", "slug", "created_at")
      VALUES
        ($1, 'Upgrade Organization A', $2, now()),
        ($3, 'Upgrade Organization B', $4, now())
    \`,
    [
      ids.orgA,
      \`upgrade-org-a-\${ids.orgA}\`,
      ids.orgB,
      \`upgrade-org-b-\${ids.orgB}\`,
    ],
  );

  await client.query(
    \`
      INSERT INTO "member" (
        "id", "organization_id", "user_id", "role", "created_at"
      )
      VALUES
        ($1, $2, $3, 'owner', now()),
        ($4, $5, $6, 'owner', now())
    \`,
    [
      ids.memberA,
      ids.orgA,
      ids.userA,
      ids.memberB,
      ids.orgB,
      ids.userB,
    ],
  );

  await client.query(
    \`
      INSERT INTO "leads" (
        "id", "organization_id", "name", "created_by"
      )
      VALUES
        ($1, $2, 'Upgrade Lead A', $3),
        ($4, $5, 'Upgrade Lead B', $6)
    \`,
    [
      ids.leadA,
      ids.orgA,
      ids.userA,
      ids.leadB,
      ids.orgB,
      ids.userB,
    ],
  );

  await client.query(
    \`
      INSERT INTO "quotations" (
        "organization_id", "lead_id", "quote_number",
        "issue_date", "subtotal_paise", "discount_paise",
        "tax_rate_bps", "tax_paise", "total_paise", "created_by"
      )
      VALUES
        ($1, $2, 'QTN-2025-26-0004',
          DATE '2026-03-31', 10000, 0, 0, 0, 10000, $3),
        ($1, $2, 'QTN-2026-27-0007',
          DATE '2026-04-01', 10000, 0, 0, 0, 10000, $3),
        ($1, $2, 'Q-80429E6B',
          DATE '2026-04-02', 10000, 0, 0, 0, 10000, $3),
        ($1, $2, 'QTN-2026-99-0099',
          DATE '2026-04-03', 10000, 0, 0, 0, 10000, $3),
        ($4, $5, 'QTN-2026-27-0003',
          DATE '2026-04-01', 10000, 0, 0, 0, 10000, $6)
    \`,
    [
      ids.orgA,
      ids.leadA,
      ids.userA,
      ids.orgB,
      ids.leadB,
      ids.userB,
    ],
  );

  await client.query(
    \`
      INSERT INTO "invoices" (
        "organization_id", "lead_id", "invoice_number",
        "issue_date", "due_date", "subtotal_paise",
        "discount_paise", "tax_rate_bps", "tax_paise",
        "total_paise", "created_by"
      )
      VALUES
        ($1, $2, 'INV-2025-26-0005',
          DATE '2026-03-31', DATE '2026-04-15',
          10000, 0, 0, 0, 10000, $3),
        ($1, $2, 'INV-2026-27-0012',
          DATE '2026-04-01', DATE '2026-04-15',
          10000, 0, 0, 0, 10000, $3),
        ($1, $2, 'INV-2026-99-0099',
          DATE '2026-04-02', DATE '2026-04-15',
          10000, 0, 0, 0, 10000, $3)
    \`,
    [ids.orgA, ids.leadA, ids.userA],
  );
}

async function cleanupScratchDatabase() {
  try {
    await closeDatabaseConnection();
  } finally {
    try {
      if (adminClient && scratchDatabaseCreated) {
        await adminClient.query(
          \`
            SELECT pg_terminate_backend(pid)
            FROM pg_stat_activity
            WHERE datname = $1
              AND pid <> pg_backend_pid()
          \`,
          [scratchDatabaseName],
        );

        await adminClient.query(
          \`DROP DATABASE IF EXISTS "\${scratchDatabaseName}"\`,
        );
        scratchDatabaseCreated = false;
      }
    } finally {
      if (adminClient) {
        await adminClient.end().catch(() => undefined);
        adminClient = undefined;
      }

      process.env.DATABASE_URL = databaseUrl;
      vi.restoreAllMocks();
      vi.useRealTimers();
    }
  }
}

function quoteInput(leadId: string) {
  return {
    leadId,
    validUntil: "2099-12-31",
    discount: "0.00",
    taxRate: "0",
    items: [
      {
        description: "Upgrade test service",
        quantity: 1,
        unitPrice: "100.00",
      },
    ],
  };
}

describe("financial document sequence populated upgrade", () => {
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-05T12:00:00.000Z"));

    scratchUrl.pathname = \`/\${scratchDatabaseName}\`;
    adminClient = new Client({
      connectionString: maintenanceUrl.toString(),
    });

    try {
      await adminClient.connect();
      await adminClient.query(\`CREATE DATABASE "\${scratchDatabaseName}"\`);
      scratchDatabaseCreated = true;

      const scratchClient = new Client({
        connectionString: scratchUrl.toString(),
      });

      try {
        await scratchClient.connect();
        const migrationFiles = await readMigrationFilenames();

        for (const filename of migrationFiles.slice(0, -1)) {
          await executeMigration(scratchClient, filename);
        }

        await seedHistoricalDocuments(scratchClient);

        const finalMigration = migrationFiles.at(-1);
        if (!finalMigration) {
          throw new Error("The migration journal contains no migrations.");
        }

        await executeMigration(scratchClient, finalMigration);
      } finally {
        await scratchClient.end().catch(() => undefined);
      }

      process.env.DATABASE_URL = scratchUrl.toString();
    } catch (error) {
      await cleanupScratchDatabase();
      throw error;
    }
  }, 120_000);

  afterAll(async () => {
    await cleanupScratchDatabase();
  }, 120_000);

  it("uses the scratch database through the DAL's lazy database connection", async () => {
    const [databaseRow] = await getDb().select({
      name: sql<string>\`current_database()\`,
    });

    expect(databaseRow?.name).toBe(scratchDatabaseName);
  });

  it("backfills historical counters and allocates subsequent numbers through the DAL", async () => {
    const db = getDb();

    const seeded = await db
      .select({
        organizationId: financialDocumentSequences.organizationId,
        documentType: financialDocumentSequences.documentType,
        financialYearStart: financialDocumentSequences.financialYearStart,
        lastNumber: financialDocumentSequences.lastNumber,
      })
      .from(financialDocumentSequences);

    expect(seeded).toHaveLength(5);
    expect(seeded).toEqual(
      expect.arrayContaining([
        {
          organizationId: ids.orgA,
          documentType: "quotation",
          financialYearStart: 2025,
          lastNumber: 4,
        },
        {
          organizationId: ids.orgA,
          documentType: "quotation",
          financialYearStart: 2026,
          lastNumber: 7,
        },
        {
          organizationId: ids.orgA,
          documentType: "invoice",
          financialYearStart: 2025,
          lastNumber: 5,
        },
        {
          organizationId: ids.orgA,
          documentType: "invoice",
          financialYearStart: 2026,
          lastNumber: 12,
        },
        {
          organizationId: ids.orgB,
          documentType: "quotation",
          financialYearStart: 2026,
          lastNumber: 3,
        },
      ]),
    );

    const [organizationBInvoiceCounter] = await db
      .select()
      .from(financialDocumentSequences)
      .where(
        and(
          eq(financialDocumentSequences.organizationId, ids.orgB),
          eq(financialDocumentSequences.documentType, "invoice"),
        ),
      );
    expect(organizationBInvoiceCounter).toBeUndefined();

    const historicalQuotes = await db
      .select({ quoteNumber: quotations.quoteNumber })
      .from(quotations)
      .where(eq(quotations.organizationId, ids.orgA));
    expect(historicalQuotes.map((row) => row.quoteNumber)).toEqual(
      expect.arrayContaining([
        "QTN-2025-26-0004",
        "QTN-2026-27-0007",
        "Q-80429E6B",
        "QTN-2026-99-0099",
      ]),
    );

    const historicalInvoices = await db
      .select({ invoiceNumber: invoices.invoiceNumber })
      .from(invoices)
      .where(eq(invoices.organizationId, ids.orgA));
    expect(historicalInvoices.map((row) => row.invoiceNumber)).toEqual(
      expect.arrayContaining([
        "INV-2025-26-0005",
        "INV-2026-27-0012",
        "INV-2026-99-0099",
      ]),
    );

    authenticate();
    const quotationA = await createQuotation(quoteInput(ids.leadA));
    expect((await getQuotation({ id: quotationA.id })).quoteNumber).toBe(
      "QTN-2026-27-0008",
    );

    await markQuotationSent({ id: quotationA.id });
    await acceptQuotation({ id: quotationA.id });
    const invoiceA = await createInvoiceFromQuotation({
      quotationId: quotationA.id,
      dueDate: "2099-12-31",
    });
    expect((await getInvoice({ id: invoiceA.id })).invoice.invoiceNumber).toBe(
      "INV-2026-27-0013",
    );

    authenticate(ids.userB, ids.orgB);
    const quotationB = await createQuotation(quoteInput(ids.leadB));
    expect((await getQuotation({ id: quotationB.id })).quoteNumber).toBe(
      "QTN-2026-27-0004",
    );

    await markQuotationSent({ id: quotationB.id });
    await acceptQuotation({ id: quotationB.id });
    const invoiceB = await createInvoiceFromQuotation({
      quotationId: quotationB.id,
      dueDate: "2099-12-31",
    });
    expect((await getInvoice({ id: invoiceB.id })).invoice.invoiceNumber).toBe(
      "INV-2026-27-0001",
    );

    vi.setSystemTime(new Date("2027-04-01T12:00:00.000Z"));
    const nextYearQuotation = await createQuotation(quoteInput(ids.leadA));
    expect(
      (await getQuotation({ id: nextYearQuotation.id })).quoteNumber,
    ).toBe("QTN-2027-28-0001");
  }, 120_000);
});
