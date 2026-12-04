import "server-only";

import { randomUUID } from "node:crypto";

import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { AccessDeniedError, InvalidInputError } from "../auth/errors";
import { getActiveOrganizationContext } from "../auth/session";
import { getDb } from "../db";
import {
  invoiceItems,
  invoices,
  leads,
  member,
  payments,
  quotationItems,
  quotations,
} from "../db/schema";
import { calculateQuoteTotals, parseInrToPaise, parseTaxRateBps } from "./money";
import {
  createInvoiceFromQuotationSchema,
  createQuotationSchema,
  invoiceIdSchema,
  quotationIdSchema,
  recordPaymentSchema,
  updateQuotationSchema,
} from "./schema";

const roles = z.enum(["owner", "admin", "member"]);

function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new InvalidInputError();
  }

  return result.data;
}

async function getContext() {
  const current = await getActiveOrganizationContext();

  if (!roles.safeParse(current.role).success) {
    throw new AccessDeniedError();
  }

  const [membership] = await getDb()
    .select({ id: member.id })
    .from(member)
    .where(
      and(
        eq(member.organizationId, current.organizationId),
        eq(member.userId, current.userId),
      ),
    )
    .limit(1);

  if (!membership) {
    throw new AccessDeniedError();
  }

  return { ...current, memberId: membership.id };
}

function todayInOrganizationTimeZone() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

function validateDate(value: string) {
  const parsed = new Date(value + "T00:00:00.000Z");

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    throw new InvalidInputError();
  }
}

function buildItems(items: Array<{ description: string; quantity: number; unitPrice: string }>) {
  return items.map((item, sortOrder) => {
    const unitPricePaise = parseInrToPaise(item.unitPrice);
    return {
      description: item.description.trim(),
      quantity: item.quantity,
      unitPricePaise,
      lineTotalPaise: BigInt(item.quantity) * unitPricePaise,
      sortOrder,
    };
  });
}

function calculate(items: Array<{ description: string; quantity: number; unitPrice: string }>, discount: string, taxRate: string) {
  const discountPaise = parseInrToPaise(discount);
  const taxRateBps = parseTaxRateBps(taxRate);
  const totals = calculateQuoteTotals(items, discountPaise, taxRateBps);
  return { ...totals, taxRateBps };
}

export async function createQuotation(input: unknown) {
  const parsed = parseInput(createQuotationSchema, input);
  const current = await getContext();
  const today = todayInOrganizationTimeZone();

  if (parsed.validUntil) {
    validateDate(parsed.validUntil);
    if (parsed.validUntil < today) {
      throw new InvalidInputError();
    }
  }

  const [lead] = await getDb()
    .select({ id: leads.id, status: leads.status })
    .from(leads)
    .where(
      and(
        eq(leads.id, parsed.leadId),
        eq(leads.organizationId, current.organizationId),
        isNull(leads.archivedAt),
      ),
    )
    .limit(1);

  if (!lead || lead.status === "won" || lead.status === "lost") {
    throw new AccessDeniedError();
  }

  const totals = calculate(parsed.items, parsed.discount, parsed.taxRate);
  const items = buildItems(parsed.items);
  const id = randomUUID();
  const now = new Date();

  await getDb().transaction(async (tx) => {
    await tx.insert(quotations).values({
      id,
      organizationId: current.organizationId,
      leadId: parsed.leadId,
      quoteNumber: "Q-" + id.slice(0, 8).toUpperCase(),
      currency: "INR",
      status: "draft",
      issueDate: today,
      validUntil: parsed.validUntil ?? null,
      subtotalPaise: totals.subtotalPaise,
      discountPaise: totals.discountPaise,
      taxRateBps: totals.taxRateBps,
      taxPaise: totals.taxPaise,
      totalPaise: totals.totalPaise,
      createdBy: current.userId,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(quotationItems).values(
      items.map((item) => ({
        ...item,
        organizationId: current.organizationId,
        quotationId: id,
      })),
    );
  });

  return { id, leadId: parsed.leadId };
}

export async function updateQuotation(input: unknown) {
  const parsed = parseInput(updateQuotationSchema, input);
  const current = await getContext();
  const today = todayInOrganizationTimeZone();

  if (parsed.validUntil) {
    validateDate(parsed.validUntil);
    if (parsed.validUntil < today) {
      throw new InvalidInputError();
    }
  }

  const totals = calculate(parsed.items, parsed.discount, parsed.taxRate);
  const items = buildItems(parsed.items);

  return getDb().transaction(async (tx) => {
    const [quote] = await tx
      .select({ id: quotations.id, status: quotations.status, leadId: quotations.leadId })
      .from(quotations)
      .where(
        and(
          eq(quotations.id, parsed.id),
          eq(quotations.organizationId, current.organizationId),
        ),
      )
      .for("update")
      .limit(1);

    if (!quote || quote.status !== "draft") {
      throw new AccessDeniedError();
    }

    await tx
      .update(quotations)
      .set({
        validUntil: parsed.validUntil ?? null,
        subtotalPaise: totals.subtotalPaise,
        discountPaise: totals.discountPaise,
        taxRateBps: totals.taxRateBps,
        taxPaise: totals.taxPaise,
        totalPaise: totals.totalPaise,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(quotations.id, parsed.id),
          eq(quotations.organizationId, current.organizationId),
        ),
      );

    await tx
      .delete(quotationItems)
      .where(
        and(
          eq(quotationItems.quotationId, parsed.id),
          eq(quotationItems.organizationId, current.organizationId),
        ),
      );

    await tx.insert(quotationItems).values(
      items.map((item) => ({
        ...item,
        organizationId: current.organizationId,
        quotationId: parsed.id,
      })),
    );

    return { id: parsed.id, leadId: quote.leadId };
  });
}

export async function markQuotationSent(input: unknown) {
  const parsed = parseInput(quotationIdSchema, input);
  const current = await getContext();

  return getDb().transaction(async (tx) => {
    const [quote] = await tx
      .select({ id: quotations.id, leadId: quotations.leadId, status: quotations.status })
      .from(quotations)
      .where(
        and(
          eq(quotations.id, parsed.id),
          eq(quotations.organizationId, current.organizationId),
        ),
      )
      .for("update")
      .limit(1);

    if (!quote || quote.status !== "draft") {
      throw new AccessDeniedError();
    }

    const [lead] = await tx
      .select({ id: leads.id, status: leads.status, archivedAt: leads.archivedAt })
      .from(leads)
      .where(
        and(
          eq(leads.id, quote.leadId),
          eq(leads.organizationId, current.organizationId),
        ),
      )
      .limit(1);

    if (!lead || lead.archivedAt || lead.status === "won" || lead.status === "lost") {
      throw new AccessDeniedError();
    }

    const now = new Date();
    await tx
      .update(quotations)
      .set({ status: "sent", sentAt: now, updatedAt: now })
      .where(
        and(
          eq(quotations.id, parsed.id),
          eq(quotations.organizationId, current.organizationId),
        ),
      );

    if (lead.status === "new" || lead.status === "contacted") {
      await tx
        .update(leads)
        .set({ status: "quoted", updatedAt: now })
        .where(
          and(
            eq(leads.id, quote.leadId),
            eq(leads.organizationId, current.organizationId),
          ),
        );
    }

    return { id: parsed.id, leadId: quote.leadId };
  });
}

export async function acceptQuotation(input: unknown) {
  const parsed = parseInput(quotationIdSchema, input);
  const current = await getContext();
  const today = todayInOrganizationTimeZone();

  return getDb().transaction(async (tx) => {
    const [quote] = await tx
      .select({ id: quotations.id, status: quotations.status, validUntil: quotations.validUntil, leadId: quotations.leadId })
      .from(quotations)
      .where(
        and(
          eq(quotations.id, parsed.id),
          eq(quotations.organizationId, current.organizationId),
        ),
      )
      .for("update")
      .limit(1);

    if (
      !quote ||
      quote.status !== "sent" ||
      (quote.validUntil !== null && quote.validUntil < today)
    ) {
      throw new AccessDeniedError();
    }

    await tx
      .update(quotations)
      .set({ status: "accepted", acceptedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(quotations.id, parsed.id),
          eq(quotations.organizationId, current.organizationId),
        ),
      );

    return { id: parsed.id, leadId: quote.leadId };
  });
}

export async function rejectQuotation(input: unknown) {
  const parsed = parseInput(quotationIdSchema, input);
  const current = await getContext();

  return getDb().transaction(async (tx) => {
    const [quote] = await tx
      .select({ id: quotations.id, status: quotations.status, leadId: quotations.leadId })
      .from(quotations)
      .where(
        and(
          eq(quotations.id, parsed.id),
          eq(quotations.organizationId, current.organizationId),
        ),
      )
      .for("update")
      .limit(1);

    if (!quote || quote.status !== "sent") {
      throw new AccessDeniedError();
    }

    await tx
      .update(quotations)
      .set({ status: "rejected", rejectedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(quotations.id, parsed.id),
          eq(quotations.organizationId, current.organizationId),
        ),
      );

    return { id: parsed.id, leadId: quote.leadId };
  });
}

export async function createInvoiceFromQuotation(input: unknown) {
  const parsed = parseInput(createInvoiceFromQuotationSchema, input);
  const current = await getContext();
  const today = todayInOrganizationTimeZone();
  validateDate(parsed.dueDate);

  if (parsed.dueDate < today) {
    throw new InvalidInputError();
  }

  return getDb().transaction(async (tx) => {
    const [quote] = await tx
      .select()
      .from(quotations)
      .where(
        and(
          eq(quotations.id, parsed.quotationId),
          eq(quotations.organizationId, current.organizationId),
        ),
      )
      .for("update")
      .limit(1);

    if (!quote || quote.status !== "accepted") {
      throw new AccessDeniedError();
    }

    const [existing] = await tx
      .select({ id: invoices.id })
      .from(invoices)
      .where(
        and(
          eq(invoices.organizationId, current.organizationId),
          eq(invoices.quotationId, quote.id),
        ),
      )
      .limit(1);

    if (existing) {
      throw new InvalidInputError();
    }

    const quoteItems = await tx
      .select()
      .from(quotationItems)
      .where(
        and(
          eq(quotationItems.organizationId, current.organizationId),
          eq(quotationItems.quotationId, quote.id),
        ),
      )
      .orderBy(asc(quotationItems.sortOrder), asc(quotationItems.id));

    if (!quoteItems.length) {
      throw new InvalidInputError();
    }

    const id = randomUUID();
    const now = new Date();

    await tx.insert(invoices).values({
      id,
      organizationId: current.organizationId,
      leadId: quote.leadId,
      quotationId: quote.id,
      invoiceNumber: "INV-" + id.slice(0, 8).toUpperCase(),
      currency: "INR",
      status: "open",
      issueDate: today,
      dueDate: parsed.dueDate,
      subtotalPaise: quote.subtotalPaise,
      discountPaise: quote.discountPaise,
      taxRateBps: quote.taxRateBps,
      taxPaise: quote.taxPaise,
      totalPaise: quote.totalPaise,
      createdBy: current.userId,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(invoiceItems).values(
      quoteItems.map((item) => ({
        organizationId: current.organizationId,
        invoiceId: id,
        description: item.description,
        quantity: item.quantity,
        unitPricePaise: item.unitPricePaise,
        lineTotalPaise: item.lineTotalPaise,
        sortOrder: item.sortOrder,
      })),
    );

    return { id, leadId: quote.leadId };
  });
}

export async function recordPayment(input: unknown) {
  const parsed = parseInput(recordPaymentSchema, input);
  const current = await getContext();
  const amountPaise = parseInrToPaise(parsed.amount);

  if (amountPaise <= 0n) {
    throw new InvalidInputError();
  }

  return getDb().transaction(async (tx) => {
    const [invoice] = await tx
      .select({
        id: invoices.id,
        totalPaise: invoices.totalPaise,
        status: invoices.status,
      })
      .from(invoices)
      .where(
        and(
          eq(invoices.id, parsed.invoiceId),
          eq(invoices.organizationId, current.organizationId),
        ),
      )
      .for("update")
      .limit(1);

    if (!invoice || invoice.status !== "open") {
      throw new AccessDeniedError();
    }

    const recordedPayments = await tx
      .select({ amountPaise: payments.amountPaise })
      .from(payments)
      .where(
        and(
          eq(payments.invoiceId, invoice.id),
          eq(payments.organizationId, current.organizationId),
        ),
      );

    const paidPaise = recordedPayments.reduce((sum, payment) => sum + payment.amountPaise, 0n);
    const outstandingPaise = invoice.totalPaise - paidPaise;

    if (amountPaise > outstandingPaise) {
      throw new InvalidInputError();
    }

    const [created] = await tx
      .insert(payments)
      .values({
        organizationId: current.organizationId,
        invoiceId: invoice.id,
        amountPaise,
        method: parsed.method,
        reference: parsed.reference || null,
        createdBy: current.userId,
      })
      .returning({ id: payments.id });

    return { id: created.id, invoiceId: invoice.id };
  });
}

export async function voidInvoice(input: unknown) {
  const parsed = parseInput(invoiceIdSchema, input);
  const current = await getContext();

  return getDb().transaction(async (tx) => {
    const [invoice] = await tx
      .select({ id: invoices.id, status: invoices.status })
      .from(invoices)
      .where(
        and(
          eq(invoices.id, parsed.id),
          eq(invoices.organizationId, current.organizationId),
        ),
      )
      .for("update")
      .limit(1);

    if (!invoice || invoice.status !== "open") {
      throw new AccessDeniedError();
    }

    const [payment] = await tx
      .select({ id: payments.id })
      .from(payments)
      .where(
        and(
          eq(payments.invoiceId, invoice.id),
          eq(payments.organizationId, current.organizationId),
        ),
      )
      .limit(1);

    if (payment) {
      throw new InvalidInputError();
    }

    await tx
      .update(invoices)
      .set({ status: "void", voidedAt: new Date(), voidedBy: current.userId, updatedAt: new Date() })
      .where(
        and(
          eq(invoices.id, invoice.id),
          eq(invoices.organizationId, current.organizationId),
        ),
      );

    return { id: invoice.id };
  });
}

export async function getQuotation(input: unknown) {
  const parsed = parseInput(quotationIdSchema, input);
  const current = await getContext();

  const [quote] = await getDb()
    .select()
    .from(quotations)
    .where(
      and(
        eq(quotations.id, parsed.id),
        eq(quotations.organizationId, current.organizationId),
      ),
    )
    .limit(1);

  if (!quote) {
    throw new AccessDeniedError();
  }

  const items = await getDb()
    .select()
    .from(quotationItems)
    .where(
      and(
        eq(quotationItems.quotationId, quote.id),
        eq(quotationItems.organizationId, current.organizationId),
      ),
    )
    .orderBy(asc(quotationItems.sortOrder), asc(quotationItems.id));

  const today = todayInOrganizationTimeZone();
  const displayStatus =
    quote.status === "sent" && quote.validUntil !== null && quote.validUntil < today
      ? "expired"
      : quote.status;

  return { ...quote, displayStatus, items };
}

export async function getInvoice(input: unknown) {
  const parsed = parseInput(invoiceIdSchema, input);
  const current = await getContext();

  const [invoice] = await getDb()
    .select()
    .from(invoices)
    .where(
      and(
        eq(invoices.id, parsed.id),
        eq(invoices.organizationId, current.organizationId),
      ),
    )
    .limit(1);

  if (!invoice) {
    throw new AccessDeniedError();
  }

  const [items, recordedPayments] = await Promise.all([
    getDb()
      .select()
      .from(invoiceItems)
      .where(
        and(
          eq(invoiceItems.invoiceId, invoice.id),
          eq(invoiceItems.organizationId, current.organizationId),
        ),
      )
      .orderBy(asc(invoiceItems.sortOrder), asc(invoiceItems.id)),
    getDb()
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.invoiceId, invoice.id),
          eq(payments.organizationId, current.organizationId),
        ),
      )
      .orderBy(desc(payments.paidAt), desc(payments.id)),
  ]);

  const paidPaise = recordedPayments.reduce((sum, payment) => sum + payment.amountPaise, 0n);
  const outstandingPaise = invoice.totalPaise - paidPaise;
  const paymentStatus =
    invoice.status === "void"
      ? "void"
      : outstandingPaise === 0n
        ? "paid"
        : paidPaise === 0n
          ? "unpaid"
          : "partially_paid";

  return { invoice, items, payments: recordedPayments, paidPaise, outstandingPaise, paymentStatus };
}

export async function listLeadFinancialRecords(input: unknown) {
  const parsed = parseInput(z.object({ leadId: z.string().uuid() }), input);
  const current = await getContext();

  const [lead] = await getDb()
    .select({ id: leads.id })
    .from(leads)
    .where(
      and(
        eq(leads.id, parsed.leadId),
        eq(leads.organizationId, current.organizationId),
      ),
    )
    .limit(1);

  if (!lead) {
    throw new AccessDeniedError();
  }

  const [quoteRows, invoiceRows] = await Promise.all([
    getDb()
      .select({
        id: quotations.id,
        quoteNumber: quotations.quoteNumber,
        status: quotations.status,
        issueDate: quotations.issueDate,
        validUntil: quotations.validUntil,
        totalPaise: quotations.totalPaise,
      })
      .from(quotations)
      .where(
        and(
          eq(quotations.leadId, parsed.leadId),
          eq(quotations.organizationId, current.organizationId),
        ),
      )
      .orderBy(desc(quotations.createdAt), desc(quotations.id)),
    getDb()
      .select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        status: invoices.status,
        issueDate: invoices.issueDate,
        dueDate: invoices.dueDate,
        totalPaise: invoices.totalPaise,
      })
      .from(invoices)
      .where(
        and(
          eq(invoices.leadId, parsed.leadId),
          eq(invoices.organizationId, current.organizationId),
        ),
      )
      .orderBy(desc(invoices.createdAt), desc(invoices.id)),
  ]);

  return { quotations: quoteRows, invoices: invoiceRows };
}

export function getSafeFinanceError() {
  return "We couldn't complete this financial action. Check the details and try again.";
}
