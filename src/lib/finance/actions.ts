"use server";

import { revalidatePath } from "next/cache";

import {
  acceptQuotation,
  createInvoiceFromQuotation,
  createQuotation,
  getSafeFinanceError,
  markQuotationSent,
  recordPayment,
  reversePayment,
  rejectQuotation,
  updateQuotation,
  voidInvoice,
} from "./dal";

function refreshLead(leadId: string) {
  revalidatePath("/leads/" + leadId);
}

export async function createQuotationAction(input: unknown) {
  try {
    const data = await createQuotation(input);
    refreshLead(data.leadId);
    return { ok: true as const, data };
  } catch {
    return { ok: false as const, error: getSafeFinanceError() };
  }
}

export async function updateQuotationAction(input: unknown) {
  try {
    const data = await updateQuotation(input);
    refreshLead(data.leadId);
    return { ok: true as const, data };
  } catch {
    return { ok: false as const, error: getSafeFinanceError() };
  }
}

export async function markQuotationSentAction(input: unknown) {
  try {
    const data = await markQuotationSent(input);
    refreshLead(data.leadId);
    return { ok: true as const, data };
  } catch {
    return { ok: false as const, error: getSafeFinanceError() };
  }
}

export async function acceptQuotationAction(input: unknown) {
  try {
    const data = await acceptQuotation(input);
    refreshLead(data.leadId);
    return { ok: true as const, data };
  } catch {
    return { ok: false as const, error: getSafeFinanceError() };
  }
}

export async function rejectQuotationAction(input: unknown) {
  try {
    const data = await rejectQuotation(input);
    refreshLead(data.leadId);
    return { ok: true as const, data };
  } catch {
    return { ok: false as const, error: getSafeFinanceError() };
  }
}

export async function createInvoiceFromQuotationAction(input: unknown) {
  try {
    const data = await createInvoiceFromQuotation(input);
    refreshLead(data.leadId);
    return { ok: true as const, data };
  } catch {
    return { ok: false as const, error: getSafeFinanceError() };
  }
}

export async function recordPaymentAction(input: unknown) {
  try {
    const data = await recordPayment(input);
    revalidatePath("/leads");
    return { ok: true as const, data };
  } catch {
    return { ok: false as const, error: getSafeFinanceError() };
  }
}

export async function voidInvoiceAction(input: unknown) {
  try {
    const data = await voidInvoice(input);
    revalidatePath("/leads");
    return { ok: true as const, data };
  } catch {
    return { ok: false as const, error: getSafeFinanceError() };
  }
}

export async function reversePaymentAction(input: unknown) {
  try {
    const data = await reversePayment(input);
    revalidatePath("/leads");
    return { ok: true as const, data };
  } catch {
    return { ok: false as const, error: getSafeFinanceError() };
  }
}
