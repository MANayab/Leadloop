"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { getOptionalSession } from "@/lib/auth/session";

export async function createOrganizationAction(formData: FormData) {
  const parsed = z
    .object({ name: z.string().trim().min(2).max(80) })
    .safeParse({ name: formData.get("name") });

  if (!parsed.success) {
    return { ok: false as const, message: "Enter an organization name." };
  }

  try {
    const session = await getOptionalSession();
    if (!session) {
      return { ok: false as const, message: "Please sign in again." };
    }

    const slug = `${parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48)}-${crypto.randomUUID().slice(0, 8)}`;

    const created = await auth.api.createOrganization({
      body: { name: parsed.data.name, slug },
      headers: await headers(),
    });
    const organizationId = (created as { id?: string } | null)?.id;

    if (!organizationId) {
      return { ok: false as const, message: "The organization could not be created." };
    }

    await auth.api.setActiveOrganization({
      body: { organizationId },
      headers: await headers(),
    });
  } catch (error) {
    const driverErrors: Array<Record<string, unknown>> = [];
    let currentError: unknown = error;

    for (let depth = 0; depth < 5 && currentError; depth += 1) {
      if (typeof currentError !== "object" || currentError === null) {
        driverErrors.push({ value: String(currentError) });
        break;
      }

      const candidate = currentError as {
        name?: unknown;
        message?: unknown;
        code?: unknown;
        severity?: unknown;
        detail?: unknown;
        constraint?: unknown;
        schema?: unknown;
        table?: unknown;
        column?: unknown;
        position?: unknown;
        routine?: unknown;
        cause?: unknown;
      };

      driverErrors.push({
        name: candidate.name,
        message: candidate.message,
        code: candidate.code,
        severity: candidate.severity,
        detail: candidate.detail,
        constraint: candidate.constraint,
        schema: candidate.schema,
        table: candidate.table,
        column: candidate.column,
        position: candidate.position,
        routine: candidate.routine,
      });

      currentError = candidate.cause;
    }

    console.error("[Leadloop] Workspace creation driver errors:", driverErrors);
    return { ok: false as const, message: "The organization could not be created." };
  }

  redirect("/leads");
}
