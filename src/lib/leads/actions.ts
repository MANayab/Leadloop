"use server";

import { revalidatePath } from "next/cache";

import {
  archiveLead,
  createLead,
  findPossibleDuplicates,
  getSafeLeadError,
  listLeads,
  updateLead,
} from "./dal";

export async function listLeadsAction(input: unknown) {
  try {
    return { ok: true as const, data: await listLeads(input) };
  } catch (error) {
    return { ok: false as const, error: getSafeLeadError(error) };
  }
}

export async function findPossibleDuplicatesAction(input: unknown) {
  try {
    return { ok: true as const, data: await findPossibleDuplicates(input) };
  } catch (error) {
    return { ok: false as const, error: getSafeLeadError(error) };
  }
}

export async function createLeadAction(input: unknown) {
  try {
    const data = await createLead(input);
    revalidatePath("/leads");
    return { ok: true as const, data };
  } catch (error) {
    return { ok: false as const, error: getSafeLeadError(error) };
  }
}

export async function updateLeadAction(input: unknown) {
  try {
    const data = await updateLead(input);
    revalidatePath("/leads");
    return { ok: true as const, data };
  } catch (error) {
    return { ok: false as const, error: getSafeLeadError(error) };
  }
}

export async function archiveLeadAction(input: unknown) {
  try {
    const data = await archiveLead(input);
    revalidatePath("/leads");
    return { ok: true as const, data };
  } catch (error) {
    return { ok: false as const, error: getSafeLeadError(error) };
  }
}
