import "server-only";

import { z } from "zod";

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_NAME: z.string().trim().min(1).default("Leadloop"),
    DATABASE_URL: z.string().url().optional(),
    BETTER_AUTH_URL: z.string().url().optional(),
    BETTER_AUTH_SECRET: z.string().min(32).optional(),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === "production") {
      if (!value.BETTER_AUTH_URL) {
        context.addIssue({
          code: "custom",
          path: ["BETTER_AUTH_URL"],
          message: "BETTER_AUTH_URL is required in production.",
        });
      }
      if (!value.BETTER_AUTH_SECRET) {
        context.addIssue({
          code: "custom",
          path: ["BETTER_AUTH_SECRET"],
          message: "BETTER_AUTH_SECRET is required in production.",
        });
      }
    }
  });

export function getServerEnv() {
  return envSchema.parse(process.env);
}
