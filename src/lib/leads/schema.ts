import { z } from "zod";

export const leadStatusSchema = z.enum(["new", "contacted", "quoted", "won", "lost"]);

export const leadSourceSchema = z.enum([
  "whatsapp",
  "call",
  "walk_in",
  "referral",
  "social",
  "website",
  "other",
]);

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));

export const leadInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: optionalText(40),
  email: z.union([z.string().trim().email().max(254), z.literal("")]).optional(),
  source: leadSourceSchema.optional().or(z.literal("")),
  serviceInterest: optionalText(160),
  estimatedValue: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(),
  notes: optionalText(5000),
  status: leadStatusSchema.optional(),
  assignedTo: z.string().uuid().optional().or(z.literal("")),
  lostReason: optionalText(500),
});

export const leadUpdateSchema = leadInputSchema.partial().extend({
  id: z.string().uuid(),
});

export const leadListSchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: leadStatusSchema.optional(),
  cursor: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(50).default(20),
});
