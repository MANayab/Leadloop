import "server-only";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { member } from "@/lib/db/schema";

import { AccessDeniedError, AuthenticationRequiredError } from "./errors";

const organizationIdSchema = z.string().uuid();
const organizationRoleSchema = z.enum(["owner", "admin", "member"]);

export async function getOptionalSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireSession() {
  const session = await getOptionalSession();

  if (!session) {
    throw new AuthenticationRequiredError();
  }

  return session;
}

/**
 * Resolve the session's active organization as untrusted context, then verify
 * current membership in PostgreSQL. The cookie/session value alone grants no
 * authority.
 */
export async function getActiveOrganizationContext() {
  const session = await requireSession();
  const parsedOrganizationId = organizationIdSchema.safeParse(
    session.session.activeOrganizationId,
  );

  if (!parsedOrganizationId.success) {
    throw new AccessDeniedError();
  }

  const organizationId = parsedOrganizationId.data;
  const [membership] = await getDb()
    .select({ role: member.role })
    .from(member)
    .where(
      and(
        eq(member.organizationId, organizationId),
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
    organizationId,
    role: role.data,
  };
}
