import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("../../src/lib/auth/session", () => ({
  getActiveOrganizationContext: vi.fn(),
}));

import { and, eq, inArray } from "drizzle-orm";

import { AccessDeniedError } from "../../src/lib/auth/errors";
import { getActiveOrganizationContext } from "../../src/lib/auth/session";
import {
  archiveLead,
  findPossibleDuplicates,
  getLead,
  listLeads,
  updateLead,
} from "../../src/lib/leads/dal";
import { closeDatabaseConnection, getDb } from "../../src/lib/db";
import { leads, member, organization, user } from "../../src/lib/db/schema";

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const mockContext = vi.mocked(getActiveOrganizationContext);

describe.skipIf(!databaseAvailable)("leads DAL tenant isolation", () => {
  const db = () => getDb();
  const ids = {
    userA: crypto.randomUUID(),
    userB: crypto.randomUUID(),
    orgA: crypto.randomUUID(),
    orgB: crypto.randomUUID(),
    memberA: crypto.randomUUID(),
    memberB: crypto.randomUUID(),
    leadA: crypto.randomUUID(),
    leadB: crypto.randomUUID(),
  };

  beforeAll(async () => {
    await db()
      .insert(user)
      .values([
        {
          id: ids.userA,
          name: "User A",
          email: `a-${ids.userA}@example.test`,
        },
        {
          id: ids.userB,
          name: "User B",
          email: `b-${ids.userB}@example.test`,
        },
      ]);

    await db()
      .insert(organization)
      .values([
        {
          id: ids.orgA,
          name: "Organization A",
          slug: `org-a-${ids.orgA}`,
          createdAt: new Date(),
        },
        {
          id: ids.orgB,
          name: "Organization B",
          slug: `org-b-${ids.orgB}`,
          createdAt: new Date(),
        },
      ]);

    await db()
      .insert(member)
      .values([
        {
          id: ids.memberA,
          organizationId: ids.orgA,
          userId: ids.userA,
          role: "owner",
          createdAt: new Date(),
        },
        {
          id: ids.memberB,
          organizationId: ids.orgB,
          userId: ids.userB,
          role: "owner",
          createdAt: new Date(),
        },
      ]);

    await db()
      .insert(leads)
      .values([
        {
          id: ids.leadA,
          organizationId: ids.orgA,
          name: "Lead A",
          phone: "9876543210",
          phoneNormalized: "+919876543210",
          createdBy: ids.userA,
        },
        {
          id: ids.leadB,
          organizationId: ids.orgB,
          name: "Lead B",
          phone: "9876543210",
          phoneNormalized: "+919876543210",
          createdBy: ids.userB,
        },
      ]);
  });

  function authenticateAsUserA() {
    mockContext.mockResolvedValue({
      userId: ids.userA,
      organizationId: ids.orgA,
      role: "owner",
    } as Awaited<ReturnType<typeof getActiveOrganizationContext>>);
  }

  it("prevents User A from listing, reading, updating or archiving Org B leads", async () => {
    authenticateAsUserA();

    const result = await listLeads({});
    expect(result.items.map((item) => item.id)).not.toContain(ids.leadB);
    await expect(getLead({ id: ids.leadB })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(updateLead({ id: ids.leadB, name: "Changed" })).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
    await expect(archiveLead({ id: ids.leadB })).rejects.toBeInstanceOf(AccessDeniedError);

    const [untouched] = await db()
      .select({ name: leads.name, archivedAt: leads.archivedAt })
      .from(leads)
      .where(and(eq(leads.id, ids.leadB), eq(leads.organizationId, ids.orgB)));

    expect(untouched?.name).toBe("Lead B");
    expect(untouched?.archivedAt).toBeNull();
  });

  it("returns no data for a non-member", async () => {
    mockContext.mockRejectedValue(new AccessDeniedError());

    await expect(listLeads({})).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(findPossibleDuplicates({ phone: "9876543210" })).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
  });

  it("does not detect duplicate phones across organizations", async () => {
    authenticateAsUserA();

    const orgAResults = await findPossibleDuplicates({ phone: "9876543210" });
    expect(orgAResults).toHaveLength(1);
    expect(orgAResults[0]?.id).toBe(ids.leadA);

    mockContext.mockResolvedValue({
      userId: ids.userB,
      organizationId: ids.orgB,
      role: "owner",
    } as Awaited<ReturnType<typeof getActiveOrganizationContext>>);

    const orgBResults = await findPossibleDuplicates({ phone: "9876543210" });
    expect(orgBResults).toHaveLength(1);
    expect(orgBResults[0]?.id).toBe(ids.leadB);
  });

  afterAll(async () => {
    await db()
      .delete(leads)
      .where(inArray(leads.id, [ids.leadA, ids.leadB]));
    await db()
      .delete(organization)
      .where(inArray(organization.id, [ids.orgA, ids.orgB]));
    await db()
      .delete(user)
      .where(inArray(user.id, [ids.userA, ids.userB]));
    await closeDatabaseConnection();
  });
});
