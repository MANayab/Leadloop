import { z } from "zod";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid calendar date")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);

    if (
      year === undefined ||
      month === undefined ||
      day === undefined ||
      year < 1 ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > 31
    ) {
      return false;
    }

    const date = new Date(Date.UTC(year, month - 1, day));

    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, "Invalid calendar date");

export const dashboardPresetPeriodSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("today"),
  }),
  z.object({
    type: z.literal("7_days"),
  }),
  z.object({
    type: z.literal("30_days"),
  }),
  z.object({
    type: z.literal("this_month"),
  }),
]);

export const dashboardCustomPeriodSchema = z
  .object({
    type: z.literal("custom"),
    startDate: calendarDateSchema,
    endDate: calendarDateSchema,
  })
  .refine(({ startDate, endDate }) => startDate <= endDate, {
    message: "Start date must be on or before end date",
    path: ["startDate"],
  });

export const dashboardPeriodSchema = z.discriminatedUnion("type", [
  ...dashboardPresetPeriodSchema.options,
  dashboardCustomPeriodSchema,
]);

export type DashboardPeriodSelection = z.infer<typeof dashboardPeriodSchema>;

export type DashboardPresetPeriod = z.infer<typeof dashboardPresetPeriodSchema>;

export type DashboardCustomPeriod = z.infer<typeof dashboardCustomPeriodSchema>;
