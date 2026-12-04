import "server-only";

import { randomUUID } from "node:crypto";

import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import { AccessDeniedError, InvalidInputError } from "../auth/errors";
import { getActiveOrganizationContext } from "../auth/session";
import { getDb } from "../db";
import {
  financialAuditEvents,
  financialDocumentSequences,
  invoiceItems,
  invoices,
  leads,
  member,
  organization,
  paymentReversals,
  payments,
  quotationItems,
  quotations,
} from "../db/schema";
import { calculateQuoteTotals, parseInrToPaise, parseTaxRateBps } from "./money";
import {
  formatFinancialDocumentNumber,
  getDateInTimeZone,
  getFinancialYearStart,
} from "./financial-year";
import {
  createInvoiceFromQuotationSchema,
  createQuotationSchema,
  invoiceIdSchema,
  quotationIdSchema,
  recordPaymentSchema,
  reversePaymentSchema,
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
    .select({ id: member.id, role: member.role, timeZone: organization.timeZone })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(
      and(eq(member.organizationId, current.organizationId), eq(member.userId, current.userId)),
    )
    .limit(1);

  const verifiedRole = membership ? roles.safeParse(membership.role) : null;
  if (!membership || !verifiedRole?.success) {
    throw new AccessDeniedError();
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: membership.timeZone });
  } catch {
    throw new AccessDeniedError();
  }

  return {
    ...current,
    role: verifiedRole.data,
    memberId: membership.id,
    timeZone: membership.timeZone,
  };
}

function todayInOrganizationTimeZone(timeZone: string) {
  return getDateInTimeZone(new Date(), timeZone);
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

function calculate(
  items: Array<{ description: string; quantity: number; unitPrice: string }>,
  discount: string,
  taxRate: string,
) {
  const discountPaise = parseInrToPaise(discount);
  const taxRateBps = parseTaxRateBps(taxRate);
  const totals = calculateQuoteTotals(items, discountPaise, taxRateBps);
  return { ...totals, taxRateBps };
}

export async function createQuotation(input: unknown) {
  const parsed = parseInput(createQuotationSchema, input);
  const current = await getContext();
  const today = todayInOrganizationTimeZone(current.timeZone);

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
    const financialYearStart = getFinancialYearStart(today);
    await tx
      .insert(financialDocumentSequences)
      .values({
        organizationId: current.organizationId,
        documentType: "quotation",
        financialYearStart,
        lastNumber: 0,
        updatedAt: now,
      })
      .onConflictDoNothing();
    const [currentSequence] = await tx
      .select({
        id: financialDocumentSequences.id,
        lastNumber: financialDocumentSequences.lastNumber,
      })
      .from(financialDocumentSequences)
      .where(
        and(
          eq(financialDocumentSequences.organizationId, current.organizationId),
          eq(financialDocumentSequences.documentType, "quotation"),
          eq(financialDocumentSequences.financialYearStart, financialYearStart),
        ),
      )
      .for("update")
      .limit(1);
    if (!currentSequence || currentSequence.lastNumber >= 9999) throw new InvalidInputError();
    const [sequence] = await tx
      .update(financialDocumentSequences)
      .set({ lastNumber: currentSequence.lastNumber + 1, updatedAt: now })
      .where(eq(financialDocumentSequences.id, currentSequence.id))
      .returning({ lastNumber: financialDocumentSequences.lastNumber });
    if (!sequence) throw new InvalidInputError();
    const quoteNumber = formatFinancialDocumentNumber(
      "quotation",
      financialYearStart,
      sequence.lastNumber,
    );

    await tx.insert(quotations).values({
      id,
      organizationId: current.organizationId,
      leadId: parsed.leadId,
      quoteNumber,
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
    await tx.insert(financialAuditEvents).values({
      organizationId: current.organizationId,
      actorUserId: current.userId,
      eventType: "quotation.created",
      entityType: "quotation",
      entityId: id,
      details: { documentNumber: quoteNumber },
    });
  });

  return { id, leadId: parsed.leadId };
}

export async function updateQuotation(input: unknown) {
  const parsed = parseInput(updateQuotationSchema, input);
  const current = await getContext();
  const today = todayInOrganizationTimeZone(current.timeZone);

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
        and(eq(quotations.id, parsed.id), eq(quotations.organizationId, current.organizationId)),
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
        and(eq(quotations.id, parsed.id), eq(quotations.organizationId, current.organizationId)),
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
    await tx.insert(financialAuditEvents).values({
      organizationId: current.organizationId,
      actorUserId: current.userId,
      eventType: "quotation.updated",
      entityType: "quotation",
      entityId: parsed.id,
      details: {},
    });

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
        and(eq(quotations.id, parsed.id), eq(quotations.organizationId, current.organizationId)),
      )
      .for("update")
      .limit(1);

    if (!quote || quote.status !== "draft") {
      throw new AccessDeniedError();
    }

    const [lead] = await tx
      .select({ id: leads.id, status: leads.status, archivedAt: leads.archivedAt })
      .from(leads)
      .where(and(eq(leads.id, quote.leadId), eq(leads.organizationId, current.organizationId)))
      .limit(1);

    if (!lead || lead.archivedAt || lead.status === "won" || lead.status === "lost") {
      throw new AccessDeniedError();
    }

    const now = new Date();
    await tx
      .update(quotations)
      .set({ status: "sent", sentAt: now, updatedAt: now })
      .where(
        and(eq(quotations.id, parsed.id), eq(quotations.organizationId, current.organizationId)),
      );

    if (lead.status === "new" || lead.status === "contacted") {
      await tx
        .update(leads)
        .set({ status: "quoted", updatedAt: now })
        .where(and(eq(leads.id, quote.leadId), eq(leads.organizationId, current.organizationId)));
    }
    await tx.insert(financialAuditEvents).values({
      organizationId: current.organizationId,
      actorUserId: current.userId,
      eventType: "quotation.sent",
      entityType: "quotation",
      entityId: quote.id,
      details: {},
    });

    return { id: parsed.id, leadId: quote.leadId };
  });
}

export async function acceptQuotation(input: unknown) {
  const parsed = parseInput(quotationIdSchema, input);
  const current = await getContext();
  const today = todayInOrganizationTimeZone(current.timeZone);

  return getDb().transaction(async (tx) => {
    const [quote] = await tx
      .select({
        id: quotations.id,
        status: quotations.status,
        validUntil: quotations.validUntil,
        leadId: quotations.leadId,
      })
      .from(quotations)
      .where(
        and(eq(quotations.id, parsed.id), eq(quotations.organizationId, current.organizationId)),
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
        and(eq(quotations.id, parsed.id), eq(quotations.organizationId, current.organizationId)),
      );
    await tx.insert(financialAuditEvents).values({
      organizationId: current.organizationId,
      actorUserId: current.userId,
      eventType: "quotation.accepted",
      entityType: "quotation",
      entityId: quote.id,
      details: {},
    });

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
        and(eq(quotations.id, parsed.id), eq(quotations.organizationId, current.organizationId)),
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
        and(eq(quotations.id, parsed.id), eq(quotations.organizationId, current.organizationId)),
      );
    await tx.insert(financialAuditEvents).values({
      organizationId: current.organizationId,
      actorUserId: current.userId,
      eventType: "quotation.rejected",
      entityType: "quotation",
      entityId: quote.id,
      details: {},
    });

    return { id: parsed.id, leadId: quote.leadId };
  });
}

export async function createInvoiceFromQuotation(input: unknown) {
  const parsed = parseInput(createInvoiceFromQuotationSchema, input);
  const current = await getContext();
  const today = todayInOrganizationTimeZone(current.timeZone);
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
    const year = Number(today.slice(0, 4));
    const month = Number(today.slice(5, 7));
    const financialYearStart = month >= 4 ? year : year - 1;
    await tx
      .insert(financialDocumentSequences)
      .values({
        organizationId: current.organizationId,
        documentType: "invoice",
        financialYearStart,
        lastNumber: 0,
        updatedAt: now,
      })
      .onConflictDoNothing();
    const [currentSequence] = await tx
      .select({
        id: financialDocumentSequences.id,
        lastNumber: financialDocumentSequences.lastNumber,
      })
      .from(financialDocumentSequences)
      .where(
        and(
          eq(financialDocumentSequences.organizationId, current.organizationId),
          eq(financialDocumentSequences.documentType, "invoice"),
          eq(financialDocumentSequences.financialYearStart, financialYearStart),
        ),
      )
      .for("update")
      .limit(1);
    if (!currentSequence || currentSequence.lastNumber >= 9999) throw new InvalidInputError();
    const [sequence] = await tx
      .update(financialDocumentSequences)
      .set({ lastNumber: currentSequence.lastNumber + 1, updatedAt: now })
      .where(eq(financialDocumentSequences.id, currentSequence.id))
      .returning({ lastNumber: financialDocumentSequences.lastNumber });
    if (!sequence) throw new InvalidInputError();
    const invoiceNumber = formatFinancialDocumentNumber(
      "invoice",
      financialYearStart,
      sequence.lastNumber,
    );

    await tx.insert(invoices).values({
      id,
      organizationId: current.organizationId,
      leadId: quote.leadId,
      quotationId: quote.id,
      invoiceNumber,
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
    await tx.insert(financialAuditEvents).values({
      organizationId: current.organizationId,
      actorUserId: current.userId,
      eventType: "invoice.created",
      entityType: "invoice",
      entityId: id,
      details: { documentNumber: invoiceNumber },
    });

    return { id, leadId: quote.leadId };
  });
}

export async function recordPayment(input: unknown) {
  const parsed = parseInput(recordPaymentSchema, input);
  const current = await getContext();
  const amountPaise = parseInrToPaise(parsed.amount);

  if (amountPaise <= 0n) throw new InvalidInputError();

  return getDb().transaction(async (tx) => {
    const [prior] = await tx
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.organizationId, current.organizationId),
          eq(payments.idempotencyKey, parsed.idempotencyKey),
        ),
      )
      .limit(1);
    if (prior) {
      if (
        prior.invoiceId !== parsed.invoiceId ||
        prior.amountPaise !== amountPaise ||
        prior.method !== parsed.method ||
        prior.reference !== (parsed.reference || null)
      ) {
        throw new InvalidInputError();
      }
      return { id: prior.id, invoiceId: prior.invoiceId, replayed: true };
    }

    const [invoice] = await tx
      .select({
        id: invoices.id,
        totalPaise: invoices.totalPaise,
        status: invoices.status,
      })
      .from(invoices)
      .where(
        and(eq(invoices.id, parsed.invoiceId), eq(invoices.organizationId, current.organizationId)),
      )
      .for("update")
      .limit(1);
    if (!invoice || invoice.status !== "open") throw new AccessDeniedError();

    const [paymentTotals] = await tx
      .select({
        paid: sql<string>`coalesce(sum(${payments.amountPaise}), 0)::text`,
      })
      .from(payments)
      .where(
        and(
          eq(payments.organizationId, current.organizationId),
          eq(payments.invoiceId, invoice.id),
        ),
      );
    const [reversalTotals] = await tx
      .select({
        reversed: sql<string>`coalesce(sum(${paymentReversals.amountPaise}), 0)::text`,
      })
      .from(paymentReversals)
      .innerJoin(
        payments,
        and(
          eq(paymentReversals.organizationId, payments.organizationId),
          eq(paymentReversals.paymentId, payments.id),
        ),
      )
      .where(
        and(
          eq(paymentReversals.organizationId, current.organizationId),
          eq(payments.invoiceId, invoice.id),
        ),
      );
    const netPaid = BigInt(paymentTotals?.paid ?? "0") - BigInt(reversalTotals?.reversed ?? "0");
    if (amountPaise > invoice.totalPaise - netPaid) throw new InvalidInputError();

    const [created] = await tx
      .insert(payments)
      .values({
        organizationId: current.organizationId,
        invoiceId: invoice.id,
        amountPaise,
        method: parsed.method,
        reference: parsed.reference || null,
        idempotencyKey: parsed.idempotencyKey,
        createdBy: current.userId,
      })
      .onConflictDoNothing({
        target: [payments.organizationId, payments.idempotencyKey],
      })
      .returning({ id: payments.id });

    if (!created) {
      const [conflict] = await tx
        .select()
        .from(payments)
        .where(
          and(
            eq(payments.organizationId, current.organizationId),
            eq(payments.idempotencyKey, parsed.idempotencyKey),
          ),
        )
        .limit(1);
      if (
        !conflict ||
        conflict.invoiceId !== parsed.invoiceId ||
        conflict.amountPaise !== amountPaise ||
        conflict.method !== parsed.method ||
        conflict.reference !== (parsed.reference || null)
      )
        throw new InvalidInputError();
      return { id: conflict.id, invoiceId: conflict.invoiceId, replayed: true };
    }

    await tx.insert(financialAuditEvents).values({
      organizationId: current.organizationId,
      actorUserId: current.userId,
      eventType: "payment.recorded",
      entityType: "payment",
      entityId: created.id,
      details: { invoiceId: invoice.id, amountPaise: amountPaise.toString() },
    });
    return { id: created.id, invoiceId: invoice.id, replayed: false };
  });
}

export async function reversePayment(input: unknown) {
  const parsed = parseInput(reversePaymentSchema, input);
  const current = await getContext();
  if (current.role !== "owner" && current.role !== "admin") throw new AccessDeniedError();
  const amountPaise = parseInrToPaise(parsed.amount);
  if (amountPaise <= 0n) throw new InvalidInputError();

  return getDb().transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(payments)
      .where(
        and(eq(payments.id, parsed.paymentId), eq(payments.organizationId, current.organizationId)),
      )
      .limit(1);
    if (!payment) throw new AccessDeniedError();

    const [invoice] = await tx
      .select({ id: invoices.id, status: invoices.status })
      .from(invoices)
      .where(
        and(
          eq(invoices.id, payment.invoiceId),
          eq(invoices.organizationId, current.organizationId),
        ),
      )
      .for("update")
      .limit(1);
    if (!invoice || invoice.status !== "open") throw new AccessDeniedError();

    const [paymentLocked] = await tx
      .select({ id: payments.id, amountPaise: payments.amountPaise })
      .from(payments)
      .where(and(eq(payments.id, payment.id), eq(payments.organizationId, current.organizationId)))
      .for("update")
      .limit(1);
    if (!paymentLocked) throw new AccessDeniedError();

    const [reversalTotals] = await tx
      .select({
        reversed: sql<string>`coalesce(sum(${paymentReversals.amountPaise}), 0)::text`,
      })
      .from(paymentReversals)
      .where(
        and(
          eq(paymentReversals.organizationId, current.organizationId),
          eq(paymentReversals.paymentId, payment.id),
        ),
      );
    const remaining = paymentLocked.amountPaise - BigInt(reversalTotals?.reversed ?? "0");
    if (amountPaise > remaining) throw new InvalidInputError();

    const [reversal] = await tx
      .insert(paymentReversals)
      .values({
        organizationId: current.organizationId,
        paymentId: payment.id,
        amountPaise,
        reason: parsed.reason.trim(),
        createdBy: current.userId,
      })
      .returning({ id: paymentReversals.id });
    await tx.insert(financialAuditEvents).values({
      organizationId: current.organizationId,
      actorUserId: current.userId,
      eventType: "payment.reversed",
      entityType: "payment",
      entityId: payment.id,
      // Keep free-form reversal reasons in the reversal record only.
      // Audit metadata must not duplicate user-entered text or customer data.
      details: {
        reversalId: reversal.id,
        amountPaise: amountPaise.toString(),
      },
    });
    return { id: reversal.id, paymentId: payment.id, invoiceId: invoice.id };
  });
}

export async function voidInvoice(input: unknown) {
  const parsed = parseInput(invoiceIdSchema, input);
  const current = await getContext();

  return getDb().transaction(async (tx) => {
    const [invoice] = await tx
      .select({ id: invoices.id, status: invoices.status })
      .from(invoices)
      .where(and(eq(invoices.id, parsed.id), eq(invoices.organizationId, current.organizationId)))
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
      .set({
        status: "void",
        voidedAt: new Date(),
        voidedBy: current.userId,
        updatedAt: new Date(),
      })
      .where(and(eq(invoices.id, invoice.id), eq(invoices.organizationId, current.organizationId)));
    await tx.insert(financialAuditEvents).values({
      organizationId: current.organizationId,
      actorUserId: current.userId,
      eventType: "invoice.voided",
      entityType: "invoice",
      entityId: invoice.id,
      details: {},
    });

    return { id: invoice.id };
  });
}

export async function getQuotation(input: unknown) {
  const parsed = parseInput(quotationIdSchema, input);
  const current = await getContext();

  const [quote] = await getDb()
    .select()
    .from(quotations)
    .where(and(eq(quotations.id, parsed.id), eq(quotations.organizationId, current.organizationId)))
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

  const today = todayInOrganizationTimeZone(current.timeZone);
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
    .where(and(eq(invoices.id, parsed.id), eq(invoices.organizationId, current.organizationId)))
    .limit(1);

  if (!invoice) {
    throw new AccessDeniedError();
  }

  const [items, recordedPayments, reversalRows] = await Promise.all([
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
    getDb()
      .select({
        amountPaise: paymentReversals.amountPaise,
        paymentId: paymentReversals.paymentId,
        reason: paymentReversals.reason,
        createdAt: paymentReversals.createdAt,
      })
      .from(paymentReversals)
      .innerJoin(
        payments,
        and(
          eq(paymentReversals.organizationId, payments.organizationId),
          eq(paymentReversals.paymentId, payments.id),
        ),
      )
      .where(
        and(
          eq(paymentReversals.organizationId, current.organizationId),
          eq(payments.invoiceId, invoice.id),
        ),
      )
      .orderBy(desc(paymentReversals.createdAt), desc(paymentReversals.id)),
  ]);

  const reversedByPayment = new Map<string, bigint>();
  for (const reversal of reversalRows) {
    reversedByPayment.set(
      reversal.paymentId,
      (reversedByPayment.get(reversal.paymentId) ?? 0n) + reversal.amountPaise,
    );
  }
  const paidPaise =
    recordedPayments.reduce((sum, payment) => sum + payment.amountPaise, 0n) -
    reversalRows.reduce((sum, reversal) => sum + reversal.amountPaise, 0n);
  const outstandingPaise = invoice.totalPaise - paidPaise;
  const paymentStatus =
    invoice.status === "void"
      ? "void"
      : outstandingPaise === 0n
        ? "paid"
        : paidPaise === 0n
          ? "unpaid"
          : "partially_paid";

  return {
    invoice,
    items,
    payments: recordedPayments.map((payment) => ({
      ...payment,
      reversedPaise: reversedByPayment.get(payment.id) ?? 0n,
    })),
    reversals: reversalRows.filter((reversal) =>
      recordedPayments.some((payment) => payment.id === reversal.paymentId),
    ),
    paidPaise,
    outstandingPaise,
    paymentStatus,
  };
}

export async function listLeadFinancialRecords(input: unknown) {
  const parsed = parseInput(z.object({ leadId: z.string().uuid() }), input);
  const current = await getContext();

  const [lead] = await getDb()
    .select({ id: leads.id })
    .from(leads)
    .where(and(eq(leads.id, parsed.leadId), eq(leads.organizationId, current.organizationId)))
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

  return { quotations: quoteRows, invoices: invoiceRows, role: current.role };
}

export function getSafeFinanceError() {
  return "We couldn't complete this financial action. Check the details and try again.";
}
