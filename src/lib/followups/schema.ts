import { z } from "zod";

export const followUpChannelSchema = z.enum(["call", "whatsapp", "visit", "other"]);

export const followUpCreateSchema = z.object({
  leadId: z.string().uuid(),
  dueAt: z.string().datetime(),
  title: z.string().trim().min(1).max(200),
  channel: followUpChannelSchema,
});

export const followUpIdSchema = z.object({
  id: z.string().uuid(),
});

export const followUpCompleteSchema = followUpIdSchema.extend({
  completedNote: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const followUpSnoozeSchema = followUpIdSchema.extend({
  dueAt: z.string().datetime(),
});

export const todayScopeSchema = z.object({ scope: z.enum(["mine", "everyone"]).default("mine") });
