import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("../../src/lib/auth/session", () => ({
  getActiveOrganizationContext: vi.fn(),
}));

import { and, eq, inArray } from "drizzle-orm";

import { AccessDeniedError } from "../../src/lib/auth/errors";
import { getActiveOrganizationContext } from "../../src/lib/auth/session";
import { closeDatabaseConnection, getDb } from "../../src/lib/db";
import { followups, leads, member, organization, user } from "../../src/lib/db/schema";
import { archiveLead, updateLead } from "../../src/lib/leads/dal";
import {
  completeFollowUp,
  createOrRescheduleFollowUp,
  getFollowUp,
  getTodayOverview,
  listLeadFollowUps,
  snoozeFollowUp,
} from "../../src/lib/followups/dal";

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const mockContext = vi.mocked(getActiveOrganizationContext);

describe.skipIf(!databaseAvailable)("follow-ups DAL tenant isolation and lifecycle", () => {
  const db = () => getDb();
  const ids = {
    userA: crypto.randomUUID(),
    userA2: crypto.randomUUID(),
    userB: crypto.randomUUID(),
    orgA: crypto.randomUUID(),
    orgB: crypto.randomUUID(),
    memberA: crypto.randomUUID(),
    memberA2: crypto.randomUUID(),
    memberB: crypto.randomUUID(),
    leadA: crypto.randomUUID(),
    leadOtherAssigned: crypto.randomUUID(),
    leadB: crypto.randomUUID(),
    leadWon: crypto.randomUUID(),
    leadLost: crypto.randomUUID(),
    leadArchived: crypto.randomUUID(),
    followUpB: crypto.randomUUID(),
    followUpOtherMember: crypto.randomUUID(),
  };

  beforeAll(async () => {
    await db()
      .insert(user)
      .values([
        { id: ids.userA, name: "User A", email: `a-${ids.userA}@example.test` },
        { id: ids.userA2, name: "User A2", email: `a2-${ids.userA2}@example.test` },
        { id: ids.userB, name: "User B", email: `b-${ids.userB}@example.test` },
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
          id: ids.memberA2,
          organizationId: ids.orgA,
          userId: ids.userA2,
          role: "member",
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
        { id: ids.leadA, organizationId: ids.orgA, name: "Lead A", createdBy: ids.userA },
        {
          id: ids.leadOtherAssigned,
          organizationId: ids.orgA,
          name: "Other assignee lead",
          assignedTo: ids.memberA2,
          createdBy: ids.userA,
        },
        { id: ids.leadB, organizationId: ids.orgB, name: "Lead B", createdBy: ids.userB },
        { id: ids.leadWon, organizationId: ids.orgA, name: "Won lead", createdBy: ids.userA },
        { id: ids.leadLost, organizationId: ids.orgA, name: "Lost lead", createdBy: ids.userA },
        {
          id: ids.leadArchived,
          organizationId: ids.orgA,
          name: "Archived lead",
          createdBy: ids.userA,
        },
      ]);

    await db()
      .insert(followups)
      .values([
        {
          id: ids.followUpB,
          organizationId: ids.orgB,
          leadId: ids.leadB,
          dueAt: new Date("2026-12-05T04:30:00.000Z"),
          title: "Org B follow-up",
          channel: "call",
          status: "open",
          assignedTo: ids.memberB,
          createdBy: ids.userB,
        },
        {
          id: ids.followUpOtherMember,
          organizationId: ids.orgA,
          leadId: ids.leadA,
          dueAt: new Date("2026-12-05T04:30:00.000Z"),
          title: "Assigned to another member",
          channel: "visit",
          status: "open",
          assignedTo: ids.memberA2,
          createdBy: ids.userA,
        },
      ]);
  });

  function authenticate(userId = ids.userA, organizationId = ids.orgA, role = "owner") {
    mockContext.mockResolvedValue({
      userId,
      organizationId,
      role,
    } as Awaited<ReturnType<typeof getActiveOrganizationContext>>);
  }

  function input(leadId: string, title = "Call customer", dueAt = "2026-12-06T04:30:00.000Z") {
    return { leadId, title, dueAt, channel: "call" as const };
  }

  it("prevents User A from reading, creating, completing or snoozing Org B follow-ups", async () => {
    authenticate();

    await expect(getFollowUp({ id: ids.followUpB })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(listLeadFollowUps({ leadId: ids.leadB })).resolves.toEqual({
      open: null,
      history: [],
    });
    await expect(createOrRescheduleFollowUp(input(ids.leadB))).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
    await expect(completeFollowUp({ id: ids.followUpB })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(
      snoozeFollowUp({ id: ids.followUpB, dueAt: "2026-12-07T04:30:00.000Z" }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
  });

  it("prevents members from acting on another member's assigned follow-up", async () => {
    authenticate(ids.userA, ids.orgA, "member");

    await expect(getFollowUp({ id: ids.followUpOtherMember })).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
    await expect(completeFollowUp({ id: ids.followUpOtherMember })).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
    await expect(
      snoozeFollowUp({
        id: ids.followUpOtherMember,
        dueAt: "2026-12-08T04:30:00.000Z",
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(getTodayOverview({ scope: "everyone" })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(createOrRescheduleFollowUp(input(ids.leadOtherAssigned))).rejects.toBeInstanceOf(
      AccessDeniedError,
    );

    authenticate(ids.userA, ids.orgA, "owner");
    await expect(
      completeFollowUp({ id: ids.followUpOtherMember, completedNote: "Completed the call" }),
    ).resolves.toMatchObject({ id: ids.followUpOtherMember });
    await expect(getFollowUp({ id: ids.followUpOtherMember })).resolves.toMatchObject({
      completedNote: "Completed the call",
      status: "done",
    });
  });

  it("reschedules the existing open follow-up and enforces the partial unique index", async () => {
    authenticate();
    const first = await createOrRescheduleFollowUp(input(ids.leadA, "First call"));
    const second = await createOrRescheduleFollowUp(
      input(ids.leadA, "Second call", "2026-12-07T04:30:00.000Z"),
    );

    expect(second.id).toBe(first.id);

    const rows = await db()
      .select()
      .from(followups)
      .where(
        and(
          eq(followups.organizationId, ids.orgA),
          eq(followups.leadId, ids.leadA),
          eq(followups.status, "open"),
        ),
      );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.title).toBe("Second call");
    expect(rows[0]?.assignedTo).toBe(ids.memberA);
    const history = await listLeadFollowUps({ leadId: ids.leadA });
    expect(history.history.some((item) => item.status === "done")).toBe(true);

    await expect(
      db()
        .insert(followups)
        .values({
          organizationId: ids.orgA,
          leadId: ids.leadA,
          dueAt: new Date("2026-12-09T04:30:00.000Z"),
          title: "Duplicate open",
          channel: "other",
          status: "open",
          assignedTo: ids.memberA,
          createdBy: ids.userA,
        }),
    ).rejects.toThrow();
  });

  it("automatically cancels open follow-ups when a lead is won, lost or archived", async () => {
    authenticate();

    const won = await createOrRescheduleFollowUp(input(ids.leadWon, "Won follow-up"));
    const lost = await createOrRescheduleFollowUp(input(ids.leadLost, "Lost follow-up"));
    const archived = await createOrRescheduleFollowUp(
      input(ids.leadArchived, "Archived follow-up"),
    );

    await updateLead({ id: ids.leadWon, status: "won" });
    await updateLead({ id: ids.leadLost, status: "lost" });
    await archiveLead({ id: ids.leadArchived });

    const rows = await db()
      .select({ id: followups.id, status: followups.status })
      .from(followups)
      .where(inArray(followups.id, [won.id, lost.id, archived.id]));

    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.status === "cancelled")).toBe(true);
    const wonHistory = await listLeadFollowUps({ leadId: ids.leadWon });
    expect(wonHistory.history[0]?.status).toBe("cancelled");
  });

  afterAll(async () => {
    await db().delete(followups).where(eq(followups.organizationId, ids.orgA));
    await db().delete(followups).where(eq(followups.organizationId, ids.orgB));
    await db()
      .delete(leads)
      .where(
        inArray(leads.id, [
          ids.leadA,
          ids.leadOtherAssigned,
          ids.leadB,
          ids.leadWon,
          ids.leadLost,
          ids.leadArchived,
        ]),
      );
    await db()
      .delete(member)
      .where(inArray(member.id, [ids.memberA, ids.memberA2, ids.memberB]));
    await db()
      .delete(organization)
      .where(inArray(organization.id, [ids.orgA, ids.orgB]));
    await db()
      .delete(user)
      .where(inArray(user.id, [ids.userA, ids.userA2, ids.userB]));
    await closeDatabaseConnection();
  });
});
