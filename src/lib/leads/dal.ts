import "server-only";

import { and, desc, eq, ilike, isNull, lt, or } from "drizzle-orm";
import { z } from "zod";

import { AccessDeniedError, InvalidInputError } from "../auth/errors";
import { getActiveOrganizationContext } from "../auth/session";
import { getDb } from "../db";
import { followups, leads, member, user } from "../db/schema";

import { normalizePhone } from "./phone";
import { leadInputSchema, leadListSchema, leadUpdateSchema } from "./schema";

const roles = z.enum(["owner", "admin", "member"]);

async function getContext() {
  const current = await getActiveOrganizationContext();

  if (!roles.safeParse(current.role).success) {
    throw new AccessDeniedError();
  }

  return current;
}

function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new InvalidInputError();
  }

  return result.data;
}

async function validateAssignee(id: string | undefined, organizationId: string) {
  if (!id) {
    return null;
  }

  const [target] = await getDb()
    .select({ id: member.id })
    .from(member)
    .where(and(eq(member.id, id), eq(member.organizationId, organizationId)))
    .limit(1);

  if (!target) {
    throw new InvalidInputError();
  }

  return target.id;
}

export async function createLead(input: unknown) {
  const parsed = parseInput(leadInputSchema, input);
  const current = await getContext();
  const assignedTo = await validateAssignee(parsed.assignedTo || undefined, current.organizationId);
  const phoneNormalized = normalizePhone(parsed.phone);

  const [created] = await getDb()
    .insert(leads)
    .values({
      organizationId: current.organizationId,
      name: parsed.name,
      phone: parsed.phone || null,
      phoneNormalized,
      email: parsed.email || null,
      source: parsed.source || null,
      serviceInterest: parsed.serviceInterest || null,
      estimatedValue: parsed.estimatedValue ?? null,
      notes: parsed.notes || null,
      status: parsed.status ?? "new",
      assignedTo,
      lostReason: parsed.lostReason || null,
      createdBy: current.userId,
    })
    .returning({ id: leads.id, name: leads.name });

  return created;
}

export async function listLeads(input: unknown) {
  const parsed = parseInput(leadListSchema, input);
  const current = await getContext();
  const normalizedSearch = parsed.search?.replace(/\\D/g, "") ?? "";
  const conditions = [
    eq(leads.organizationId, current.organizationId),
    isNull(leads.archivedAt),
    parsed.status ? eq(leads.status, parsed.status) : undefined,
    parsed.search
      ? or(
          ilike(leads.name, `%${parsed.search}%`),
          ilike(leads.phone, `%${parsed.search}%`),
          normalizedSearch ? ilike(leads.phoneNormalized, `%${normalizedSearch}%`) : undefined,
        )
      : undefined,
  ];

  if (parsed.cursor) {
    const [cursor] = await getDb()
      .select({ id: leads.id, createdAt: leads.createdAt })
      .from(leads)
      .where(
        and(
          eq(leads.id, parsed.cursor),
          eq(leads.organizationId, current.organizationId),
          isNull(leads.archivedAt),
        ),
      )
      .limit(1);

    if (!cursor) {
      throw new InvalidInputError();
    }

    conditions.push(
      or(
        lt(leads.createdAt, cursor.createdAt),
        and(eq(leads.createdAt, cursor.createdAt), lt(leads.id, cursor.id)),
      ),
    );
  }

  const rows = await getDb()
    .select({
      id: leads.id,
      name: leads.name,
      phone: leads.phone,
      status: leads.status,
      source: leads.source,
      estimatedValue: leads.estimatedValue,
      createdAt: leads.createdAt,
    })
    .from(leads)
    .where(and(...conditions))
    .orderBy(desc(leads.createdAt), desc(leads.id))
    .limit(parsed.limit + 1);

  const hasMore = rows.length > parsed.limit;
  const items = hasMore ? rows.slice(0, parsed.limit) : rows;

  return {
    items,
    nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null,
  };
}

export async function getLead(input: unknown) {
  const parsed = parseInput(z.object({ id: z.string().uuid() }), input);
  const current = await getContext();

  const [lead] = await getDb()
    .select()
    .from(leads)
    .where(
      and(
        eq(leads.id, parsed.id),
        eq(leads.organizationId, current.organizationId),
        isNull(leads.archivedAt),
      ),
    )
    .limit(1);

  if (!lead) {
    throw new AccessDeniedError();
  }

  return lead;
}

export async function updateLead(input: unknown) {
  const parsed = parseInput(leadUpdateSchema, input);
  const current = await getContext();
  const { id, ...changes } = parsed;
  const assignedTo =
    changes.assignedTo !== undefined
      ? await validateAssignee(changes.assignedTo || undefined, current.organizationId)
      : undefined;
  const phoneNormalized = changes.phone !== undefined ? normalizePhone(changes.phone) : undefined;

  const values = {
    ...(changes.name !== undefined ? { name: changes.name } : {}),
    ...(changes.phone !== undefined ? { phone: changes.phone || null, phoneNormalized } : {}),
    ...(changes.email !== undefined ? { email: changes.email || null } : {}),
    ...(changes.source !== undefined ? { source: changes.source || null } : {}),
    ...(changes.serviceInterest !== undefined
      ? { serviceInterest: changes.serviceInterest || null }
      : {}),
    ...(changes.estimatedValue !== undefined ? { estimatedValue: changes.estimatedValue } : {}),
    ...(changes.notes !== undefined ? { notes: changes.notes || null } : {}),
    ...(changes.status !== undefined ? { status: changes.status } : {}),
    ...(changes.assignedTo !== undefined ? { assignedTo } : {}),
    ...(changes.lostReason !== undefined ? { lostReason: changes.lostReason || null } : {}),
    updatedAt: new Date(),
  };

  return getDb().transaction(async (tx) => {
    const [updated] = await tx
      .update(leads)
      .set(values)
      .where(
        and(
          eq(leads.id, id),
          eq(leads.organizationId, current.organizationId),
          isNull(leads.archivedAt),
        ),
      )
      .returning({ id: leads.id });

    if (!updated) {
      throw new AccessDeniedError();
    }

    if (changes.status === "won" || changes.status === "lost") {
      await tx
        .update(followups)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(
          and(
            eq(followups.organizationId, current.organizationId),
            eq(followups.leadId, id),
            eq(followups.status, "open"),
          ),
        );
    }

    return updated;
  });
}

export async function archiveLead(input: unknown) {
  const parsed = parseInput(z.object({ id: z.string().uuid() }), input);
  const current = await getContext();

  return getDb().transaction(async (tx) => {
    const [archived] = await tx
      .update(leads)
      .set({ archivedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(leads.id, parsed.id),
          eq(leads.organizationId, current.organizationId),
          isNull(leads.archivedAt),
        ),
      )
      .returning({ id: leads.id });

    if (!archived) {
      throw new AccessDeniedError();
    }

    await tx
      .update(followups)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(
        and(
          eq(followups.organizationId, current.organizationId),
          eq(followups.leadId, parsed.id),
          eq(followups.status, "open"),
        ),
      );

    return archived;
  });
}

export async function findPossibleDuplicates(input: unknown) {
  const parsed = parseInput(z.object({ phone: z.string().max(40) }), input);
  const current = await getContext();
  const normalized = normalizePhone(parsed.phone);

  if (!normalized) {
    return [];
  }

  return getDb()
    .select({ id: leads.id, name: leads.name, status: leads.status })
    .from(leads)
    .where(
      and(
        eq(leads.organizationId, current.organizationId),
        eq(leads.phoneNormalized, normalized),
        isNull(leads.archivedAt),
      ),
    )
    .limit(5);
}

export async function listLeadAssignees() {
  const current = await getContext();

  return getDb()
    .select({ id: member.id, name: user.name })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .where(eq(member.organizationId, current.organizationId))
    .orderBy(user.name);
}

export function getSafeLeadError(error: unknown) {
  void error;
  return { message: "The request could not be completed." } as const;
}
