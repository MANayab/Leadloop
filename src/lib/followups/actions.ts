"use server";

import { revalidatePath } from "next/cache";

import {
  completeFollowUp,
  createOrRescheduleFollowUp,
  getSafeFollowUpError,
  snoozeFollowUp,
} from "./dal";

export async function createOrRescheduleFollowUpAction(input: unknown) {
  try {
    const data = await createOrRescheduleFollowUp(input);
    revalidatePath("/today");
    revalidatePath(`/leads/${data.leadId}`);
    return { ok: true as const, data };
  } catch (error) {
    return { ok: false as const, error: getSafeFollowUpError(error) };
  }
}

export async function completeFollowUpAction(input: unknown) {
  try {
    const data = await completeFollowUp(input);
    revalidatePath("/today");
    revalidatePath(`/leads/${data.leadId}`);
    return { ok: true as const, data };
  } catch (error) {
    return { ok: false as const, error: getSafeFollowUpError(error) };
  }
}

export async function snoozeFollowUpAction(input: unknown) {
  try {
    const data = await snoozeFollowUp(input);
    revalidatePath("/today");
    return { ok: true as const, data };
  } catch (error) {
    return { ok: false as const, error: getSafeFollowUpError(error) };
  }
}
