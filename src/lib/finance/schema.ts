import { z } from "zod";

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .max(10);

const moneySchema = z
  .string()
  .regex(/^(0|[1-9]\d{0,11})(?:\.\d{1,2})?$/)
  .max(15);

const taxRateSchema = z
  .string()
  .regex(/^(?:100(?:\.0{1,2})?|(?:0|[1-9]\d?)(?:\.\d{1,2})?)$/)
  .max(6);

const lineItemSchema = z.object({
  description: z.string().trim().min(1).max(200),
  quantity: z.number().int().min(1).max(10_000),
  unitPrice: moneySchema,
});

const quotationFields = {
  validUntil: dateSchema.optional(),
  discount: moneySchema.default("0"),
  taxRate: taxRateSchema.default("0"),
  items: z.array(lineItemSchema).min(1).max(50),
};

export const createQuotationSchema = z.object({
  leadId: z.string().uuid(),
  ...quotationFields,
});

export const updateQuotationSchema = z.object({
  id: z.string().uuid(),
  ...quotationFields,
});

export const quotationIdSchema = z.object({ id: z.string().uuid() });

export const createInvoiceFromQuotationSchema = z.object({
  quotationId: z.string().uuid(),
  dueDate: dateSchema,
});

export const recordPaymentSchema = z.object({
  invoiceId: z.string().uuid(),
  amount: moneySchema,
  method: z.enum(["cash", "upi", "bank_transfer", "card", "cheque", "other"]),
  reference: z.string().trim().max(120).optional(),
  idempotencyKey: z.string().uuid(),
});

export const reversePaymentSchema = z.object({
  paymentId: z.string().uuid(),
  amount: moneySchema,
  reason: z.string().trim().min(1).max(500),
});

export const invoiceIdSchema = z.object({ id: z.string().uuid() });

export type QuotationInput = z.infer<typeof createQuotationSchema>;
export type QuotationUpdateInput = z.infer<typeof updateQuotationSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
