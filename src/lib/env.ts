import "server-only";

import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).default("Leadloop"),
});

export function getServerEnv() {
  return envSchema.parse(process.env);
}
