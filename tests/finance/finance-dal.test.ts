import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("../../src/lib/auth/session", () => ({
  getActiveOrganizationContext: vi.fn(),
}));

import { and, eq, sql } from "drizzle-orm";

import { AccessDeniedError, InvalidInputError } from "../../src/lib/auth/errors";
import { getActiveOrganizationContext } from "../../src/lib/auth/session";
import { closeDatabaseConnection, getDb } from "../../src/lib/db";
import {
  financialAuditEvents,
  financialDocumentSequences,
  invoices,
  leads,
  member,
  organization,
  paymentReversals,
  payments,
  quotations,
  user,
} from "../../src/lib/db/schema";
import {
  acceptQuotation,
  createInvoiceFromQuotation,
  createQuotation,
  getInvoice,
  getQuotation,
  listLeadFinancialRecords,
  markQuotationSent,
  recordPayment,
  reversePayment,
  rejectQuotation,
  updateQuotation,
  voidInvoice,
} from "../../src/lib/finance/dal";

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const mockContext = vi.mocked(getActiveOrganizationContext);

describe.skipIf(!databaseAvailable)("financial DAL tenant isolation and lifecycle", () => {
  const db = () => getDb();
  const ids = {
    userA: crypto.randomUUID(),
    userB: crypto.randomUUID(),
    orgA: crypto.randomUUID(),
    orgB: crypto.randomUUID(),
    memberA: crypto.randomUUID(),
    memberB: crypto.randomUUID(),
    leadA: crypto.randomUUID(),
    leadB: crypto.randomUUID(),
  };

  beforeAll(async () => {
    await db()
      .insert(user)
      .values([
        { id: ids.userA, name: "Finance User A", email: `finance-a-${ids.userA}@example.test` },
        { id: ids.userB, name: "Finance User B", email: `finance-b-${ids.userB}@example.test` },
      ]);

    await db()
      .insert(organization)
      .values([
        {
          id: ids.orgA,
          name: "Finance Organization A",
          slug: `finance-org-a-${ids.orgA}`,
          createdAt: new Date(),
        },
        {
          id: ids.orgB,
          name: "Finance Organization B",
          slug: `finance-org-b-${ids.orgB}`,
          createdAt: new Date(),
        },
      ]);

    await db()
      .insert(member)
      .values([
        {
          id: ids.memberA,
          organizationId: ids.orgA,
          userId: ids.userA,
          role: "owner",
          createdAt: new Date(),
        },
        {
          id: ids.memberB,
          organizationId: ids.orgB,
          userId: ids.userB,
          role: "owner",
          createdAt: new Date(),
        },
      ]);

    await db()
      .insert(leads)
      .values([
        { id: ids.leadA, organizationId: ids.orgA, name: "Finance Lead A", createdBy: ids.userA },
        { id: ids.leadB, organizationId: ids.orgB, name: "Finance Lead B", createdBy: ids.userB },
      ]);
  });

  function authenticate(userId = ids.userA, organizationId = ids.orgA) {
    mockContext.mockResolvedValue({
      userId,
      organizationId,
      role: "owner",
    } as Awaited<ReturnType<typeof getActiveOrganizationContext>>);
  }

  function datePlus(days: number) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const today = values.year + "-" + values.month + "-" + values.day;
    const date = new Date(today + "T00:00:00.000Z");
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function quoteInput(leadId: string) {
    return {
      leadId,
      validUntil: datePlus(30),
      discount: "5.00",
      taxRate: "18",
      items: [
        { description: "Consulting", quantity: 2, unitPrice: "100.01" },
        { description: "Setup", quantity: 1, unitPrice: "50.00" },
      ],
    };
  }

  it("creates, sends, accepts and converts an immutable quotation snapshot", async () => {
    authenticate();
    const created = await createQuotation(quoteInput(ids.leadA));
    const quote = await getQuotation({ id: created.id });

    expect(quote.status).toBe("draft");
    expect(quote.totalPaise).toBe(28912n);
    expect(quote.items).toHaveLength(2);
    expect(quote.items[0]?.lineTotalPaise).toBe(20002n);

    await updateQuotation({
      id: created.id,
      validUntil: datePlus(40),
      discount: "5.00",
      taxRate: "18",
      items: [{ description: "Consulting revised", quantity: 2, unitPrice: "100.01" }],
    });

    await markQuotationSent({ id: created.id });
    await expect(
      updateQuotation({ id: created.id, ...quoteInput(ids.leadA) }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(
      db()
        .select({ status: leads.status })
        .from(leads)
        .where(and(eq(leads.id, ids.leadA), eq(leads.organizationId, ids.orgA))),
    ).resolves.toMatchObject([{ status: "quoted" }]);

    await acceptQuotation({ id: created.id });
    const invoice = await createInvoiceFromQuotation({
      quotationId: created.id,
      dueDate: datePlus(10),
    });
    const details = await getInvoice({ id: invoice.id });

    expect(details.invoice.totalPaise).toBe(23012n);
    expect(details.items).toHaveLength(1);
    expect(details.items[0]?.description).toBe("Consulting revised");
    await expect(
      createInvoiceFromQuotation({ quotationId: created.id, dueDate: datePlus(10) }),
    ).rejects.toBeInstanceOf(InvalidInputError);

    await db()
      .update(leads)
      .set({ name: "Lead renamed after invoice" })
      .where(and(eq(leads.id, ids.leadA), eq(leads.organizationId, ids.orgA)));
    const afterLeadEdit = await getInvoice({ id: invoice.id });
    expect(afterLeadEdit.items[0]?.description).toBe("Consulting revised");
    expect(afterLeadEdit.invoice.totalPaise).toBe(23012n);
  });

  it("records partial payments exactly and rejects overpayment and void after payment", async () => {
    authenticate();
    const created = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: created.id });
    await acceptQuotation({ id: created.id });
    const invoice = await createInvoiceFromQuotation({
      quotationId: created.id,
      dueDate: datePlus(10),
    });

    await recordPayment({
      invoiceId: invoice.id,
      amount: "50.00",
      method: "upi",
      reference: "manual-ref-1",
      idempotencyKey: crypto.randomUUID(),
    });
    const partial = await getInvoice({ id: invoice.id });
    expect(partial.paymentStatus).toBe("partially_paid");
    expect(partial.paidPaise).toBe(5000n);
    expect(partial.outstandingPaise).toBe(23912n);

    await expect(
      recordPayment({
        invoiceId: invoice.id,
        amount: "239.13",
        method: "cash",
        idempotencyKey: crypto.randomUUID(),
      }),
    ).rejects.toBeInstanceOf(InvalidInputError);

    await recordPayment({
      invoiceId: invoice.id,
      amount: "239.12",
      method: "bank_transfer",
      idempotencyKey: crypto.randomUUID(),
    });
    const paid = await getInvoice({ id: invoice.id });
    expect(paid.paymentStatus).toBe("paid");
    expect(paid.paidPaise).toBe(28912n);
    expect(paid.outstandingPaise).toBe(0n);
    expect(paid.payments).toHaveLength(2);

    await expect(voidInvoice({ id: invoice.id })).rejects.toBeInstanceOf(InvalidInputError);
  });

  it("allows voiding an unpaid invoice but prevents later payments", async () => {
    authenticate();
    const created = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: created.id });
    await acceptQuotation({ id: created.id });
    const invoice = await createInvoiceFromQuotation({
      quotationId: created.id,
      dueDate: datePlus(10),
    });

    await voidInvoice({ id: invoice.id });
    await expect(
      recordPayment({
        invoiceId: invoice.id,
        amount: "1.00",
        method: "cash",
        idempotencyKey: crypto.randomUUID(),
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(getInvoice({ id: invoice.id })).resolves.toMatchObject({
      paymentStatus: "void",
    });
  });

  it("prevents User A from reading or mutating Org B financial records", async () => {
    authenticate(ids.userB, ids.orgB);
    const created = await createQuotation(quoteInput(ids.leadB));
    await markQuotationSent({ id: created.id });
    await acceptQuotation({ id: created.id });
    const invoice = await createInvoiceFromQuotation({
      quotationId: created.id,
      dueDate: datePlus(10),
    });
    const payment = await recordPayment({
      invoiceId: invoice.id,
      amount: "10.00",
      method: "cash",
      idempotencyKey: crypto.randomUUID(),
    });

    authenticate();
    await expect(getQuotation({ id: created.id })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(getInvoice({ id: invoice.id })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(listLeadFinancialRecords({ leadId: ids.leadB })).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
    await expect(createQuotation(quoteInput(ids.leadB))).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(
      updateQuotation({ id: created.id, ...quoteInput(ids.leadB) }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(markQuotationSent({ id: created.id })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(acceptQuotation({ id: created.id })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(rejectQuotation({ id: created.id })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(
      createInvoiceFromQuotation({ quotationId: created.id, dueDate: datePlus(10) }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(
      recordPayment({
        invoiceId: invoice.id,
        amount: "1.00",
        method: "cash",
        idempotencyKey: crypto.randomUUID(),
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(voidInvoice({ id: invoice.id })).rejects.toBeInstanceOf(AccessDeniedError);
    await expect(
      reversePayment({ paymentId: payment.id, amount: "1.00", reason: "Cross-tenant attempt" }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
  });

  it("allocates consecutive per-organization quotation numbers under concurrent creation", async () => {
    authenticate();
    const created = await Promise.all(
      Array.from({ length: 5 }, () => createQuotation(quoteInput(ids.leadA))),
    );
    const numbers = await Promise.all(
      created.map(async (item) => (await getQuotation({ id: item.id })).quoteNumber),
    );
    expect(numbers.every((number) => /^QTN-\d{4}-\d{2}-\d{4}$/.test(number))).toBe(true);
    const sequence = numbers.map((number) => Number(number.slice(-4))).sort((a, b) => a - b);
    expect(sequence).toEqual(Array.from({ length: 5 }, (_, index) => sequence[0]! + index));

    for (const quotation of created) {
      await markQuotationSent({ id: quotation.id });
      await acceptQuotation({ id: quotation.id });
    }
    const createdInvoices = await Promise.all(
      created.map((quotation) =>
        createInvoiceFromQuotation({ quotationId: quotation.id, dueDate: datePlus(15) }),
      ),
    );
    const invoiceNumbers = await Promise.all(
      createdInvoices.map(
        async (invoice) => (await getInvoice({ id: invoice.id })).invoice.invoiceNumber,
      ),
    );
    expect(invoiceNumbers.every((number) => /^INV-\d{4}-\d{2}-\d{4}$/.test(number))).toBe(true);
    const invoiceSequence = invoiceNumbers
      .map((number) => Number(number.slice(-4)))
      .sort((a, b) => a - b);
    expect(invoiceSequence).toEqual(
      Array.from({ length: 5 }, (_, index) => invoiceSequence[0]! + index),
    );
  });

  it("rolls back a financial sequence increment with its transaction", async () => {
    authenticate();
    await createQuotation(quoteInput(ids.leadA));
    const [before] = await db()
      .select({
        id: financialDocumentSequences.id,
        lastNumber: financialDocumentSequences.lastNumber,
      })
      .from(financialDocumentSequences)
      .where(
        and(
          eq(financialDocumentSequences.organizationId, ids.orgA),
          eq(financialDocumentSequences.documentType, "quotation"),
        ),
      )
      .limit(1);
    if (!before) throw new Error("Expected a quotation sequence row");

    await expect(
      db().transaction(async (tx) => {
        await tx
          .update(financialDocumentSequences)
          .set({
            lastNumber: sql`${financialDocumentSequences.lastNumber} + 1`,
          })
          .where(eq(financialDocumentSequences.id, before.id));
        throw new Error("intentional rollback");
      }),
    ).rejects.toThrow("intentional rollback");

    const [after] = await db()
      .select({ lastNumber: financialDocumentSequences.lastNumber })
      .from(financialDocumentSequences)
      .where(eq(financialDocumentSequences.id, before.id))
      .limit(1);
    expect(after?.lastNumber).toBe(before.lastNumber);
  });

  it("makes payment recording idempotent, serializes concurrent payments and appends reversals", async () => {
    authenticate();
    const created = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: created.id });
    await acceptQuotation({ id: created.id });
    const invoice = await createInvoiceFromQuotation({
      quotationId: created.id,
      dueDate: datePlus(10),
    });

    await recordPayment({
      invoiceId: invoice.id,
      amount: "239.12",
      method: "upi",
      idempotencyKey: crypto.randomUUID(),
    });
    const idempotencyKey = crypto.randomUUID();
    const payment = await recordPayment({
      invoiceId: invoice.id,
      amount: "20.00",
      method: "cash",
      idempotencyKey,
    });
    const replay = await recordPayment({
      invoiceId: invoice.id,
      amount: "20.00",
      method: "cash",
      idempotencyKey,
    });
    expect(replay).toMatchObject({ id: payment.id, replayed: true });
    await expect(
      recordPayment({ invoiceId: invoice.id, amount: "21.00", method: "cash", idempotencyKey }),
    ).rejects.toBeInstanceOf(InvalidInputError);

    const outcomes = await Promise.allSettled([
      recordPayment({
        invoiceId: invoice.id,
        amount: "20.00",
        method: "upi",
        idempotencyKey: crypto.randomUUID(),
      }),
      recordPayment({
        invoiceId: invoice.id,
        amount: "20.00",
        method: "upi",
        idempotencyKey: crypto.randomUUID(),
      }),
    ]);
    expect(outcomes.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(outcomes.filter((result) => result.status === "rejected")).toHaveLength(1);

    const [latestPayment] = await db()
      .select()
      .from(payments)
      .where(and(eq(payments.organizationId, ids.orgA), eq(payments.id, payment.id)))
      .limit(1);
    if (!latestPayment) throw new Error("Expected a persisted payment for reversal test");

    await db().update(member).set({ role: "member" }).where(eq(member.id, ids.memberA));
    await expect(
      reversePayment({ paymentId: latestPayment.id, amount: "1.00", reason: "Correction" }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await db().update(member).set({ role: "admin" }).where(eq(member.id, ids.memberA));

    const reversed = await reversePayment({
      paymentId: latestPayment.id,
      amount: "1.00",
      reason: "Customer payment correction",
    });
    expect(reversed.paymentId).toBe(latestPayment.id);
    const details = await getInvoice({ id: invoice.id });
    expect(details.reversals.some((item) => item.reason === "Customer payment correction")).toBe(
      true,
    );
    const [reversalAudit] = await db()
      .select({ details: financialAuditEvents.details })
      .from(financialAuditEvents)
      .where(
        and(
          eq(financialAuditEvents.organizationId, ids.orgA),
          eq(financialAuditEvents.entityId, latestPayment.id),
          eq(financialAuditEvents.eventType, "payment.reversed"),
        ),
      )
      .limit(1);
    expect(reversalAudit?.details).toEqual({
      reversalId: expect.any(String),
      amountPaise: "100",
    });
    expect(JSON.stringify(reversalAudit?.details)).not.toContain("Customer payment correction");
    expect(JSON.stringify(reversalAudit?.details)).not.toContain("Finance Lead A");
    expect(details.paidPaise).toBeGreaterThanOrEqual(25912n);

    await reversePayment({
      paymentId: latestPayment.id,
      amount: "19.00",
      reason: "Final correction",
    });
    await expect(
      reversePayment({ paymentId: latestPayment.id, amount: "1.00", reason: "" }),
    ).rejects.toBeInstanceOf(InvalidInputError);
    await expect(
      reversePayment({ paymentId: latestPayment.id, amount: "1.00", reason: "Too much" }),
    ).rejects.toBeInstanceOf(InvalidInputError);
    const [auditEvent] = await db()
      .select({ id: financialAuditEvents.id })
      .from(financialAuditEvents)
      .where(eq(financialAuditEvents.organizationId, ids.orgA))
      .limit(1);
    if (!auditEvent) throw new Error("Expected a financial audit event");
    await expect(
      db()
        .update(financialAuditEvents)
        .set({ eventType: "tampered" })
        .where(eq(financialAuditEvents.id, auditEvent.id)),
    ).rejects.toBeTruthy();
    await expect(
      db().delete(financialAuditEvents).where(eq(financialAuditEvents.id, auditEvent.id)),
    ).rejects.toBeTruthy();

    const [reversalRow] = await db()
      .select({ id: paymentReversals.id })
      .from(paymentReversals)
      .where(eq(paymentReversals.paymentId, latestPayment.id))
      .limit(1);
    if (!reversalRow) throw new Error("Expected a payment reversal row");
    await expect(
      db()
        .update(paymentReversals)
        .set({ reason: "tampered" })
        .where(eq(paymentReversals.id, reversalRow.id)),
    ).rejects.toBeTruthy();
    await expect(
      db().delete(paymentReversals).where(eq(paymentReversals.id, reversalRow.id)),
    ).rejects.toBeTruthy();

    await db().update(member).set({ role: "owner" }).where(eq(member.id, ids.memberA));
  });

  it("rejects the 10,000th document with a generic error and rolls back the counter", async () => {
    authenticate();
    await createQuotation(quoteInput(ids.leadA));
    const [quotationSequence] = await db()
      .select({
        id: financialDocumentSequences.id,
        lastNumber: financialDocumentSequences.lastNumber,
      })
      .from(financialDocumentSequences)
      .where(
        and(
          eq(financialDocumentSequences.organizationId, ids.orgA),
          eq(financialDocumentSequences.documentType, "quotation"),
        ),
      )
      .limit(1);
    if (!quotationSequence) throw new Error("Expected quotation sequence row");
    await db()
      .update(financialDocumentSequences)
      .set({ lastNumber: 9999 })
      .where(eq(financialDocumentSequences.id, quotationSequence.id));

    await expect(createQuotation(quoteInput(ids.leadA))).rejects.toMatchObject({
      message: "Invalid request.",
    });
    const [quotationAfter] = await db()
      .select({ lastNumber: financialDocumentSequences.lastNumber })
      .from(financialDocumentSequences)
      .where(eq(financialDocumentSequences.id, quotationSequence.id))
      .limit(1);
    expect(quotationAfter?.lastNumber).toBe(9999);
    await db()
      .update(financialDocumentSequences)
      .set({ lastNumber: quotationSequence.lastNumber })
      .where(eq(financialDocumentSequences.id, quotationSequence.id));

    const acceptedQuote = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: acceptedQuote.id });
    await acceptQuotation({ id: acceptedQuote.id });
    const [invoiceSequence] = await db()
      .select({
        id: financialDocumentSequences.id,
        lastNumber: financialDocumentSequences.lastNumber,
      })
      .from(financialDocumentSequences)
      .where(
        and(
          eq(financialDocumentSequences.organizationId, ids.orgA),
          eq(financialDocumentSequences.documentType, "invoice"),
        ),
      )
      .limit(1);
    if (!invoiceSequence) throw new Error("Expected invoice sequence row");
    await db()
      .update(financialDocumentSequences)
      .set({ lastNumber: 9999 })
      .where(eq(financialDocumentSequences.id, invoiceSequence.id));
    await expect(
      createInvoiceFromQuotation({
        quotationId: acceptedQuote.id,
        dueDate: datePlus(15),
      }),
    ).rejects.toMatchObject({ message: "Invalid request." });
    const [invoiceAfter] = await db()
      .select({ lastNumber: financialDocumentSequences.lastNumber })
      .from(financialDocumentSequences)
      .where(eq(financialDocumentSequences.id, invoiceSequence.id))
      .limit(1);
    expect(invoiceAfter?.lastNumber).toBe(9999);
    await db()
      .update(financialDocumentSequences)
      .set({ lastNumber: invoiceSequence.lastNumber })
      .where(eq(financialDocumentSequences.id, invoiceSequence.id));
  });

  it("allocates invoice numbers consecutively under concurrent invoice creation", async () => {
    authenticate();
    const quotes = await Promise.all(
      Array.from({ length: 5 }, () => createQuotation(quoteInput(ids.leadA))),
    );
    await Promise.all(
      quotes.map(async (quote) => {
        await markQuotationSent({ id: quote.id });
        await acceptQuotation({ id: quote.id });
      }),
    );
    const created = await Promise.all(
      quotes.map((quote) =>
        createInvoiceFromQuotation({ quotationId: quote.id, dueDate: datePlus(15) }),
      ),
    );
    const numbers = await Promise.all(
      created.map(async (invoice) => (await getInvoice({ id: invoice.id })).invoice.invoiceNumber),
    );
    expect(numbers.every((number) => /^INV-\d{4}-\d{2}-\d{4}$/.test(number))).toBe(true);
    const sequence = numbers.map((number) => Number(number.slice(-4))).sort((a, b) => a - b);
    expect(sequence).toEqual(Array.from({ length: 5 }, (_, index) => sequence[0]! + index));
  });

  it("does not reuse an invoice number after the invoice is voided", async () => {
    authenticate();
    const firstQuote = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: firstQuote.id });
    await acceptQuotation({ id: firstQuote.id });
    const firstInvoice = await createInvoiceFromQuotation({
      quotationId: firstQuote.id,
      dueDate: datePlus(15),
    });
    const firstNumber = (await getInvoice({ id: firstInvoice.id })).invoice.invoiceNumber;
    await voidInvoice({ id: firstInvoice.id });

    const secondQuote = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: secondQuote.id });
    await acceptQuotation({ id: secondQuote.id });
    const secondInvoice = await createInvoiceFromQuotation({
      quotationId: secondQuote.id,
      dueDate: datePlus(15),
    });
    const secondNumber = (await getInvoice({ id: secondInvoice.id })).invoice.invoiceNumber;
    expect(Number(secondNumber.slice(-4))).toBe(Number(firstNumber.slice(-4)) + 1);
  });

  it("preserves historical quotation and invoice numbers when allocating new documents", async () => {
    authenticate();
    const oldQuote = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: oldQuote.id });
    await acceptQuotation({ id: oldQuote.id });
    const oldInvoice = await createInvoiceFromQuotation({
      quotationId: oldQuote.id,
      dueDate: datePlus(15),
    });
    await db()
      .update(quotations)
      .set({ quoteNumber: "Q-000001" })
      .where(eq(quotations.id, oldQuote.id));
    await db()
      .update(invoices)
      .set({ invoiceNumber: "INV-000001" })
      .where(eq(invoices.id, oldInvoice.id));

    const newQuote = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: newQuote.id });
    await acceptQuotation({ id: newQuote.id });
    const newInvoice = await createInvoiceFromQuotation({
      quotationId: newQuote.id,
      dueDate: datePlus(15),
    });

    await expect(getQuotation({ id: oldQuote.id })).resolves.toMatchObject({
      quoteNumber: "Q-000001",
    });
    await expect(getInvoice({ id: oldInvoice.id })).resolves.toMatchObject({
      invoice: { invoiceNumber: "INV-000001" },
    });
    expect((await getQuotation({ id: newQuote.id })).quoteNumber).toMatch(/^QTN-/);
    expect((await getInvoice({ id: newInvoice.id })).invoice.invoiceNumber).toMatch(/^INV-/);
  });

  it("rejects conflicting reuse of a payment idempotency key", async () => {
    authenticate();
    const quote = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: quote.id });
    await acceptQuotation({ id: quote.id });
    const invoice = await createInvoiceFromQuotation({
      quotationId: quote.id,
      dueDate: datePlus(15),
    });
    const idempotencyKey = crypto.randomUUID();
    const first = await recordPayment({
      invoiceId: invoice.id,
      amount: "10.00",
      method: "cash",
      idempotencyKey,
    });
    await expect(
      recordPayment({
        invoiceId: invoice.id,
        amount: "11.00",
        method: "cash",
        idempotencyKey,
      }),
    ).rejects.toBeInstanceOf(InvalidInputError);
    await expect(
      recordPayment({
        invoiceId: invoice.id,
        amount: "10.00",
        method: "upi",
        idempotencyKey,
      }),
    ).rejects.toBeInstanceOf(InvalidInputError);
    expect(first.id).toBeTruthy();
  });

  it("rejects over-reversal without changing the original payment or reversal total", async () => {
    authenticate();
    const quote = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: quote.id });
    await acceptQuotation({ id: quote.id });
    const invoice = await createInvoiceFromQuotation({
      quotationId: quote.id,
      dueDate: datePlus(15),
    });
    const payment = await recordPayment({
      invoiceId: invoice.id,
      amount: "10.00",
      method: "cash",
      idempotencyKey: crypto.randomUUID(),
    });
    await reversePayment({ paymentId: payment.id, amount: "6.00", reason: "Partial correction" });
    await expect(
      reversePayment({
        paymentId: payment.id,
        amount: "4.01",
        reason: "Exceeds remaining amount",
      }),
    ).rejects.toBeInstanceOf(InvalidInputError);
    const details = await getInvoice({ id: invoice.id });
    expect(details.payments[0]?.amountPaise).toBe(1000n);
    expect(details.reversals.reduce((sum, item) => sum + item.amountPaise, 0n)).toBe(600n);
  });

  it("rejects reversal attempts by a member and by a different tenant", async () => {
    authenticate();
    const quote = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: quote.id });
    await acceptQuotation({ id: quote.id });
    const invoice = await createInvoiceFromQuotation({
      quotationId: quote.id,
      dueDate: datePlus(15),
    });
    const payment = await recordPayment({
      invoiceId: invoice.id,
      amount: "10.00",
      method: "cash",
      idempotencyKey: crypto.randomUUID(),
    });

    await db().update(member).set({ role: "member" }).where(eq(member.id, ids.memberA));
    await expect(
      reversePayment({
        paymentId: payment.id,
        amount: "1.00",
        reason: "Member denied",
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
    await db().update(member).set({ role: "owner" }).where(eq(member.id, ids.memberA));

    authenticate(ids.userB, ids.orgB);
    await expect(
      reversePayment({
        paymentId: payment.id,
        amount: "1.00",
        reason: "Cross-tenant denied",
      }),
    ).rejects.toBeInstanceOf(AccessDeniedError);
  });

  it("rejects UPDATE and DELETE on both append-only financial tables", async () => {
    authenticate();
    const quote = await createQuotation(quoteInput(ids.leadA));
    await markQuotationSent({ id: quote.id });
    await acceptQuotation({ id: quote.id });
    const invoice = await createInvoiceFromQuotation({
      quotationId: quote.id,
      dueDate: datePlus(15),
    });
    const payment = await recordPayment({
      invoiceId: invoice.id,
      amount: "10.00",
      method: "cash",
      idempotencyKey: crypto.randomUUID(),
    });
    await reversePayment({ paymentId: payment.id, amount: "1.00", reason: "Trigger test" });

    const [audit] = await db()
      .select({ id: financialAuditEvents.id })
      .from(financialAuditEvents)
      .where(eq(financialAuditEvents.entityId, payment.id))
      .limit(1);
    const [reversal] = await db()
      .select({ id: paymentReversals.id })
      .from(paymentReversals)
      .where(eq(paymentReversals.paymentId, payment.id))
      .limit(1);
    if (!audit || !reversal) throw new Error("Expected append-only rows");

    await expect(
      db()
        .update(financialAuditEvents)
        .set({ eventType: "tampered" })
        .where(eq(financialAuditEvents.id, audit.id)),
    ).rejects.toBeTruthy();
    await expect(
      db().delete(financialAuditEvents).where(eq(financialAuditEvents.id, audit.id)),
    ).rejects.toBeTruthy();
    await expect(
      db()
        .update(paymentReversals)
        .set({ reason: "tampered" })
        .where(eq(paymentReversals.id, reversal.id)),
    ).rejects.toBeTruthy();
    await expect(
      db().delete(paymentReversals).where(eq(paymentReversals.id, reversal.id)),
    ).rejects.toBeTruthy();
  });

  afterAll(async () => {
    // Financial audit and reversal rows are database-enforced append-only.
    // The integration database is ephemeral; retain these synthetic fixtures.
    await closeDatabaseConnection();
  });
});
