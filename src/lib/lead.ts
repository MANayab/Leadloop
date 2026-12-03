import { z } from "zod";

export const leadSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(24),
  source: z.enum(["WhatsApp", "Referral", "Website", "Instagram", "Other"]),
  status: z.enum(["New", "Contacted", "Qualified", "Won", "Lost"]).default("New"),
});

export type LeadInput = z.input<typeof leadSchema>;
export type Lead = z.output<typeof leadSchema>;
