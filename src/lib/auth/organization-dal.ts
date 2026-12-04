import "server-only";

import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "../db";
import { member, organization, user } from "../db/schema";

import { AccessDeniedError, InvalidInputError } from "./errors";
import { requireSession } from "./session";

const uuidSchema = z.string().uuid();
const organizationRoleSchema = z.enum(["owner", "admin", "member"]);
const organizationInputSchema = z.object({
  organizationId: uuidSchema,
});
const memberTargetSchema = z.object({
  organizationId: uuidSchema,
  memberId: uuidSchema,
});
const changeRoleSchema = memberTargetSchema.extend({
  role: z.enum(["admin", "member"]),
});

type OrganizationRole = "owner" | "admin" | "member";

async function requireMembership(organizationId: string) {
  const parsed = organizationInputSchema.safeParse({ organizationId });

  if (!parsed.success) {
    throw new InvalidInputError();
  }

  const session = await requireSession();
  const [membership] = await getDb()
    .select({ role: member.role })
    .from(member)
    .where(
      and(
        eq(member.organizationId, parsed.data.organizationId),
        eq(member.userId, session.user.id),
      ),
    )
    .limit(1);

  if (!membership) {
    throw new AccessDeniedError();
  }

  const role = organizationRoleSchema.safeParse(membership.role);

  if (!role.success) {
    throw new AccessDeniedError();
  }

  return {
    userId: session.user.id,
    organizationId: parsed.data.organizationId,
    role: role.data as OrganizationRole,
  };
}

/** Every organization read is membership-checked and tenant-predicated. */
export async function getOrganizationForCurrentUser(input: unknown) {
  const parsed = organizationInputSchema.safeParse(input);

  if (!parsed.success) {
    throw new InvalidInputError();
  }

  const context = await requireMembership(parsed.data.organizationId);
  const [result] = await getDb()
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      logo: organization.logo,
      createdAt: organization.createdAt,
    })
    .from(organization)
    .where(eq(organization.id, context.organizationId))
    .limit(1);

  return result ?? null;
}

/** Only owners and admins may enumerate membership within this organization. */
export async function listOrganizationMembers(input: unknown) {
  const parsed = organizationInputSchema.safeParse(input);

  if (!parsed.success) {
    throw new InvalidInputError();
  }

  const context = await requireMembership(parsed.data.organizationId);

  if (context.role !== "owner" && context.role !== "admin") {
    throw new AccessDeniedError();
  }

  return getDb()
    .select({
      id: member.id,
      userId: member.userId,
      role: member.role,
      createdAt: member.createdAt,
      name: user.name,
      email: user.email,
    })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .where(eq(member.organizationId, context.organizationId));
}

/**
 * Owners can grant admin/member. Admins can manage ordinary members only;
 * neither admins nor members can create or modify an owner.
 */
export async function changeOrganizationMemberRole(input: unknown) {
  const parsed = changeRoleSchema.safeParse(input);

  if (!parsed.success) {
    throw new InvalidInputError();
  }

  const context = await requireMembership(parsed.data.organizationId);

  if (context.role !== "owner" && context.role !== "admin") {
    throw new AccessDeniedError();
  }

  const [target] = await getDb()
    .select({ id: member.id, role: member.role })
    .from(member)
    .where(
      and(
        eq(member.id, parsed.data.memberId),
        eq(member.organizationId, context.organizationId),
      ),
    )
    .limit(1);

  if (!target || target.role === "owner") {
    throw new AccessDeniedError();
  }

  if (
    context.role === "admin" &&
    (target.role !== "member" || parsed.data.role !== "member")
  ) {
    throw new AccessDeniedError();
  }

  const [updated] = await getDb()
    .update(member)
    .set({ role: parsed.data.role })
    .where(
      and(
        eq(member.id, parsed.data.memberId),
        eq(member.organizationId, context.organizationId),
        ne(member.role, "owner"),
      ),
    )
    .returning({ id: member.id, role: member.role });

  if (!updated) {
    throw new AccessDeniedError();
  }

  return updated;
}

/** Owners/admins may remove members; admins cannot remove admins or owners. */
export async function removeOrganizationMember(input: unknown) {
  const parsed = memberTargetSchema.safeParse(input);

  if (!parsed.success) {
    throw new InvalidInputError();
  }

  const context = await requireMembership(parsed.data.organizationId);

  if (context.role !== "owner" && context.role !== "admin") {
    throw new AccessDeniedError();
  }

  const [target] = await getDb()
    .select({ role: member.role })
    .from(member)
    .where(
      and(
        eq(member.id, parsed.data.memberId),
        eq(member.organizationId, context.organizationId),
      ),
    )
    .limit(1);

  if (!target || target.role === "owner") {
    throw new AccessDeniedError();
  }

  if (context.role === "admin" && target.role !== "member") {
    throw new AccessDeniedError();
  }

  const deleted = await getDb()
    .delete(member)
    .where(
      and(
        eq(member.id, parsed.data.memberId),
        eq(member.organizationId, context.organizationId),
        ne(member.role, "owner"),
      ),
    )
    .returning({ id: member.id });

  if (deleted.length !== 1) {
    throw new AccessDeniedError();
  }

  return { success: true as const };
}

/** Convert internal failures to a non-enumerating public error at route/action boundaries. */
export function getSafeOrganizationError(error: unknown) {
  if (error instanceof AccessDeniedError) {
    return { message: "Resource unavailable." } as const;
  }

  if (error instanceof InvalidInputError) {
    return { message: "Invalid request." } as const;
  }

  void error;
  return {
    message: "The request could not be completed.",
  } as const;
}
