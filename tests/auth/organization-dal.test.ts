import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("../../src/lib/auth/session", () => ({
  requireSession: vi.fn(),
}));

import { and, eq, inArray } from "drizzle-orm";

import {
  changeOrganizationMemberRole,
  getOrganizationForCurrentUser,
  listOrganizationMembers,
  removeOrganizationMember,
} from "../../src/lib/auth/organization-dal";
import { AccessDeniedError } from "../../src/lib/auth/errors";
import { requireSession } from "../../src/lib/auth/session";
import { closeDatabaseConnection, getDb } from "../../src/lib/db";
import { member, organization, user } from "../../src/lib/db/schema";

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const mockRequireSession = vi.mocked(requireSession);

describe.skipIf(!databaseAvailable)("organization DAL tenant isolation", () => {
  const db = () => getDb();
  const ids = {
    userA: crypto.randomUUID(),
    userAAdmin: crypto.randomUUID(),
    userAMember: crypto.randomUUID(),
    userB: crypto.randomUUID(),
    orgA: crypto.randomUUID(),
    orgB: crypto.randomUUID(),
    memberAOwner: crypto.randomUUID(),
    memberAAdmin: crypto.randomUUID(),
    memberAMember: crypto.randomUUID(),
    memberBOwner: crypto.randomUUID(),
  };

  beforeAll(async () => {
    await db()
      .insert(user)
      .values([
        { id: ids.userA, name: "Owner A", email: `owner-a-${ids.userA}@example.test` },
        {
          id: ids.userAAdmin,
          name: "Admin A",
          email: `admin-a-${ids.userAAdmin}@example.test`,
        },
        {
          id: ids.userAMember,
          name: "Member A",
          email: `member-a-${ids.userAMember}@example.test`,
        },
        { id: ids.userB, name: "Owner B", email: `owner-b-${ids.userB}@example.test` },
      ]);

    await db()
      .insert(organization)
      .values([
        {
          id: ids.orgA,
          name: "Organization A",
          slug: `organization-a-${ids.orgA}`,
          createdAt: new Date(),
        },
        {
          id: ids.orgB,
          name: "Organization B",
          slug: `organization-b-${ids.orgB}`,
          createdAt: new Date(),
        },
      ]);

    await db()
      .insert(member)
      .values([
        {
          id: ids.memberAOwner,
          organizationId: ids.orgA,
          userId: ids.userA,
          role: "owner",
          createdAt: new Date(),
        },
        {
          id: ids.memberAAdmin,
          organizationId: ids.orgA,
          userId: ids.userAAdmin,
          role: "admin",
          createdAt: new Date(),
        },
        {
          id: ids.memberAMember,
          organizationId: ids.orgA,
          userId: ids.userAMember,
          role: "member",
          createdAt: new Date(),
        },
        {
          id: ids.memberBOwner,
          organizationId: ids.orgB,
          userId: ids.userB,
          role: "owner",
          createdAt: new Date(),
        },
      ]);
  });

  afterEach(() => {
    mockRequireSession.mockReset();
  });

  afterAll(async () => {
    await db()
      .delete(organization)
      .where(inArray(organization.id, [ids.orgA, ids.orgB]));
    await db()
      .delete(user)
      .where(inArray(user.id, [ids.userA, ids.userAAdmin, ids.userAMember, ids.userB]));
    await closeDatabaseConnection();
  });

  function authenticate(userId: string) {
    mockRequireSession.mockResolvedValue({
      user: { id: userId },
    } as unknown as Awaited<ReturnType<typeof requireSession>>);
  }

  it("denies User A reads of Organization B, including organization and member data", async () => {
    authenticate(ids.userA);

    await expect(
      getOrganizationForCurrentUser({ organizationId: ids.orgB }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(listOrganizationMembers({ organizationId: ids.orgB })).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
  });

  it("denies User A writes to Organization B membership records", async () => {
    authenticate(ids.userA);

    await expect(
      changeOrganizationMemberRole({
        organizationId: ids.orgB,
        memberId: ids.memberBOwner,
        role: "member",
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);

    const [unchanged] = await db()
      .select({ role: member.role })
      .from(member)
      .where(and(eq(member.id, ids.memberBOwner), eq(member.organizationId, ids.orgB)));

    expect(unchanged?.role).toBe("owner");
  });

  it("returns no organization data to a non-member", async () => {
    authenticate(ids.userB);

    await expect(
      getOrganizationForCurrentUser({ organizationId: ids.orgA }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(listOrganizationMembers({ organizationId: ids.orgA })).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
  });

  it("enforces member, admin, and owner role boundaries", async () => {
    authenticate(ids.userAMember);
    await expect(listOrganizationMembers({ organizationId: ids.orgA })).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
    await expect(
      changeOrganizationMemberRole({
        organizationId: ids.orgA,
        memberId: ids.memberAAdmin,
        role: "member",
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);

    authenticate(ids.userAAdmin);
    await expect(
      changeOrganizationMemberRole({
        organizationId: ids.orgA,
        memberId: ids.memberAOwner,
        role: "member",
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(
      changeOrganizationMemberRole({
        organizationId: ids.orgA,
        memberId: ids.memberAMember,
        role: "admin",
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);

    authenticate(ids.userA);
    await expect(
      changeOrganizationMemberRole({
        organizationId: ids.orgA,
        memberId: ids.memberAMember,
        role: "admin",
      }),
    ).resolves.toMatchObject({ id: ids.memberAMember, role: "admin" });

    await expect(
      removeOrganizationMember({
        organizationId: ids.orgA,
        memberId: ids.memberAOwner,
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
  });
});
