import "server-only";

import { z } from "zod";

const BUILD_ONLY_PLACEHOLDERS = {
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: "leadloop-build-only-placeholder-secret-not-for-runtime-000000000000",
  DATABASE_URL: "postgres://user:pass@localhost:5432/placeholder",
} as const;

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

      // Build sentinels are accepted only while Next.js is running its
      // production-build phase. A production server cannot start with them.
      const isNextProductionBuild =
        process.env.NEXT_PHASE === "phase-production-build" &&
        process.env.LEADLOOP_BUILD_ONLY === "1";

      if (!isNextProductionBuild) {
        if (value.BETTER_AUTH_URL === BUILD_ONLY_PLACEHOLDERS.BETTER_AUTH_URL) {
          context.addIssue({
            code: "custom",
            path: ["BETTER_AUTH_URL"],
            message: "The local build-only URL placeholder is not valid in production.",
          });
        }
        if (value.BETTER_AUTH_SECRET === BUILD_ONLY_PLACEHOLDERS.BETTER_AUTH_SECRET) {
          context.addIssue({
            code: "custom",
            path: ["BETTER_AUTH_SECRET"],
            message: "The local build-only secret placeholder is not valid in production.",
          });
        }
        if (value.DATABASE_URL === BUILD_ONLY_PLACEHOLDERS.DATABASE_URL) {
          context.addIssue({
            code: "custom",
            path: ["DATABASE_URL"],
            message: "The local build-only database URL is not valid in production.",
          });
        }
      }
    }
  });

export function getServerEnv() {
  return envSchema.parse(process.env);
}
