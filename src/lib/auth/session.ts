import "server-only";

import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { member } from "@/lib/db/schema";

import { AccessDeniedError, AuthenticationRequiredError } from "./errors";

const organizationIdSchema = z.string().uuid();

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
    .where((fields) =>
      fields,
    );

  // Membership is rechecked below with an explicit tenant predicate.
  const rows = await getDb()
    .select({ role: member.role })
    .from(member)
    .where(
      (await import("drizzle-orm")).and(
        (await import("drizzle-orm")).eq(member.organizationId, organizationId),
        (await import("drizzle-orm")).eq(member.userId, session.user.id),
      ),
    )
    .limit(1);

  if (!rows[0]) {
    throw new AccessDeniedError();
  }

  return {
    userId: session.user.id,
    organizationId,
    role: rows[0].role,
  };
}
