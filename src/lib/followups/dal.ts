import "server-only";

import {
  and,
  asc,
  desc,
  eq,
  isNull,
  lt,
  ne,
  notExists,
} from "drizzle-orm";
import { z } from "zod";

import { AccessDeniedError, InvalidInputError } from "../auth/errors";
import { getActiveOrganizationContext } from "../auth/session";
import { getDb } from "../db";
import { followups, leads, member } from "../db/schema";

import {
  followUpCompleteSchema,
  followUpCreateSchema,
  followUpIdSchema,
  followUpSnoozeSchema,
  todayScopeSchema,
} from "./schema";
import { classifyFollowUpDue, getTodayBounds } from "./time";

function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new InvalidInputError();
  }

  return result.data;
}

async function getContext() {
  const context = await getActiveOrganizationContext();
  const [currentMember] = await getDb()
    .select({ id: member.id })
    .from(member)
    .where(
      and(
        eq(member.organizationId, context.organizationId),
        eq(member.userId, context.userId),
      ),
    )
    .limit(1);

  if (!currentMember) {
    throw new AccessDeniedError();
  }

  return { ...context, memberId: currentMember.id };
}

async function requireActionableFollowUp(
  id: string,
  context: Awaited<ReturnType<typeof getContext>>,
) {
  const [item] = await getDb()
    .select({ id: followups.id, assignedTo: followups.assignedTo })
    .from(followups)
    .where(
      and(
        eq(followups.id, id),
        eq(followups.organizationId, context.organizationId),
        eq(followups.status, "open"),
      ),
    )
    .limit(1);

  if (!item || (context.role === "member" && item.assignedTo !== context.memberId)) {
    throw new AccessDeniedError();
  }

  return item;
}

export async function createOrRescheduleFollowUp(input: unknown) {
  const parsed = parseInput(followUpCreateSchema, input);
  const context = await getContext();
  const dueAt = new Date(parsed.dueAt);

  if (!Number.isFinite(dueAt.getTime())) {
    throw new InvalidInputError();
  }

  return getDb().transaction(async (tx) => {
    const [lead] = await tx
      .select({
        id: leads.id,
        assignedTo: leads.assignedTo,
        status: leads.status,
        archivedAt: leads.archivedAt,
      })
      .from(leads)
      .where(
        and(
          eq(leads.id, parsed.leadId),
          eq(leads.organizationId, context.organizationId),
        ),
      )
      .limit(1);

    if (
      !lead ||
      lead.archivedAt ||
      lead.status === "won" ||
      lead.status === "lost" ||
      (context.role === "member" && lead.assignedTo && lead.assignedTo !== context.memberId)
    ) {
      throw new AccessDeniedError();
    }

    const [existing] = await tx
      .select({ id: followups.id, assignedTo: followups.assignedTo })
      .from(followups)
      .where(
        and(
          eq(followups.organizationId, context.organizationId),
          eq(followups.leadId, lead.id),
          eq(followups.status, "open"),
        ),
      )
      .limit(1);

    if (existing && context.role === "member" && existing.assignedTo !== context.memberId) {
      throw new AccessDeniedError();
    }

    const assignedTo = lead.assignedTo ?? context.memberId;
    const [assignee] = await tx
      .select({ id: member.id })
      .from(member)
      .where(
        and(
          eq(member.id, assignedTo),
          eq(member.organizationId, context.organizationId),
        ),
      )
      .limit(1);

    if (!assignee) {
      throw new InvalidInputError();
    }

    const now = new Date();

    if (existing) {
      const [updated] = await tx
        .update(followups)
        .set({
          dueAt,
          title: parsed.title,
          channel: parsed.channel,
          assignedTo,
          updatedAt: now,
        })
        .where(
          and(
            eq(followups.id, existing.id),
            eq(followups.organizationId, context.organizationId),
            eq(followups.status, "open"),
          ),
        )
        .returning({ id: followups.id, leadId: followups.leadId });

      if (!updated) {
        throw new AccessDeniedError();
      }

      return updated;
    }

    const [created] = await tx
      .insert(followups)
      .values({
        organizationId: context.organizationId,
        leadId: lead.id,
        dueAt,
        title: parsed.title,
        channel: parsed.channel,
        status: "open",
        assignedTo,
        createdBy: context.userId,
      })
      .returning({ id: followups.id, leadId: followups.leadId });

    return created;
  });
}

export async function getFollowUp(input: unknown) {
  const parsed = parseInput(followUpIdSchema, input);
  const context = await getContext();
  const [item] = await getDb()
    .select()
    .from(followups)
    .where(
      and(
        eq(followups.id, parsed.id),
        eq(followups.organizationId, context.organizationId),
        context.role === "member" ? eq(followups.assignedTo, context.memberId) : undefined,
      ),
    )
    .limit(1);

  if (!item) {
    throw new AccessDeniedError();
  }

  return item;
}

export async function listLeadFollowUps(input: unknown) {
  const parsed = parseInput(z.object({ leadId: z.string().uuid() }), input);
  const context = await getContext();
  const conditions = [
    eq(followups.organizationId, context.organizationId),
    eq(followups.leadId, parsed.leadId),
    context.role === "member" ? eq(followups.assignedTo, context.memberId) : undefined,
  ];

  const [open] = await getDb()
    .select({
      id: followups.id,
      leadId: followups.leadId,
      dueAt: followups.dueAt,
      title: followups.title,
      channel: followups.channel,
      status: followups.status,
      assignedTo: followups.assignedTo,
      completedAt: followups.completedAt,
      completedNote: followups.completedNote,
      createdAt: followups.createdAt,
    })
    .from(followups)
    .where(and(...conditions, eq(followups.status, "open")))
    .limit(1);

  const history = await getDb()
    .select({
      id: followups.id,
      leadId: followups.leadId,
      dueAt: followups.dueAt,
      title: followups.title,
      channel: followups.channel,
      status: followups.status,
      assignedTo: followups.assignedTo,
      completedAt: followups.completedAt,
      completedNote: followups.completedNote,
      createdAt: followups.createdAt,
    })
    .from(followups)
    .where(and(...conditions, ne(followups.status, "open")))
    .orderBy(desc(followups.updatedAt), desc(followups.id))
    .limit(5);

  return { open: open ?? null, history };
}

export async function getTodayOverview(input: unknown) {
  const { scope } = parseInput(todayScopeSchema, input ?? {});
  const context = await getContext();

  if (scope === "everyone" && context.role === "member") {
    throw new AccessDeniedError();
  }

  const now = new Date();
  const bounds = getTodayBounds(now);
  const assignedFilter = scope === "mine" ? eq(followups.assignedTo, context.memberId) : undefined;
  const rows = await getDb()
    .select({
      id: followups.id,
      leadId: leads.id,
      leadName: leads.name,
      phone: leads.phone,
      leadStatus: leads.status,
      dueAt: followups.dueAt,
      title: followups.title,
      channel: followups.channel,
      assignedTo: followups.assignedTo,
    })
    .from(followups)
    .innerJoin(
      leads,
      and(
        eq(leads.id, followups.leadId),
        eq(leads.organizationId, followups.organizationId),
      ),
    )
    .where(
      and(
        eq(followups.organizationId, context.organizationId),
        eq(followups.status, "open"),
        isNull(leads.archivedAt),
        lt(followups.dueAt, bounds.startAfterSevenDays),
        assignedFilter,
      ),
    )
    .orderBy(asc(followups.dueAt), asc(followups.id));

  const overdue = rows.filter((row) => classifyFollowUpDue(row.dueAt, now) === "overdue");
  const dueToday = rows.filter((row) => classifyFollowUpDue(row.dueAt, now) === "today");
  const upcoming = rows.filter((row) => classifyFollowUpDue(row.dueAt, now) === "upcoming");

  const newLeadAssignedFilter =
    scope === "mine" ? eq(leads.assignedTo, context.memberId) : undefined;
  const newLeads = await getDb()
    .select({
      id: leads.id,
      name: leads.name,
      phone: leads.phone,
    })
    .from(leads)
    .where(
      and(
        eq(leads.organizationId, context.organizationId),
        eq(leads.status, "new"),
        isNull(leads.archivedAt),
        newLeadAssignedFilter,
        notExists(
          getDb()
            .select({ id: followups.id })
            .from(followups)
            .where(
              and(
                eq(followups.organizationId, leads.organizationId),
                eq(followups.leadId, leads.id),
                eq(followups.status, "open"),
              ),
            ),
        ),
      ),
    )
    .orderBy(desc(leads.createdAt))
    .limit(20);

  return {
    scope,
    canViewEveryone: context.role === "owner" || context.role === "admin",
    overdue,
    dueToday,
    upcoming,
    newLeads,
  };
}

export async function completeFollowUp(input: unknown) {
  const parsed = parseInput(followUpCompleteSchema, input);
  const context = await getContext();
  await requireActionableFollowUp(parsed.id, context);
  const now = new Date();
  const [completed] = await getDb()
    .update(followups)
    .set({
      status: "done",
      completedAt: now,
      completedBy: context.userId,
      completedNote: parsed.completedNote || null,
      updatedAt: now,
    })
    .where(
      and(
        eq(followups.id, parsed.id),
        eq(followups.organizationId, context.organizationId),
        eq(followups.status, "open"),
        context.role === "member" ? eq(followups.assignedTo, context.memberId) : undefined,
      ),
    )
    .returning({
      id: followups.id,
      leadId: followups.leadId,
      title: followups.title,
      channel: followups.channel,
    });

  if (!completed) {
    throw new AccessDeniedError();
  }

  return completed;
}

export async function snoozeFollowUp(input: unknown) {
  const parsed = parseInput(followUpSnoozeSchema, input);
  const context = await getContext();
  await requireActionableFollowUp(parsed.id, context);
  const dueAt = new Date(parsed.dueAt);

  if (!Number.isFinite(dueAt.getTime())) {
    throw new InvalidInputError();
  }

  const [updated] = await getDb()
    .update(followups)
    .set({ dueAt, updatedAt: new Date() })
    .where(
      and(
        eq(followups.id, parsed.id),
        eq(followups.organizationId, context.organizationId),
        eq(followups.status, "open"),
        context.role === "member" ? eq(followups.assignedTo, context.memberId) : undefined,
      ),
    )
    .returning({ id: followups.id });

  if (!updated) {
    throw new AccessDeniedError();
  }

  return updated;
}

export function getSafeFollowUpError(error: unknown) {
  void error;
  return { message: "The request could not be completed." } as const;
}
