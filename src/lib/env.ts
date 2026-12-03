import "server-only";

import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_NAME: z.string().trim().min(1).default("Leadloop"),\n  DATABASE_URL: z.string().url().optional(),
});

export function getServerEnv() {
  return envSchema.parse(process.env);
}
