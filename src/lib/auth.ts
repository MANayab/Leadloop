import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { organization } from "better-auth/plugins";

import { getDb } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

/**
 * Authentication and organization membership are provided by Better Auth.
 * Active-organization context is revalidated against membership by the DAL.
 */
const env = getServerEnv();

export const auth = betterAuth({
  appName: env.APP_NAME,
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  // Local browser origins are additional trusted origins only during
  // development. Production continues to trust its configured base URL.
  trustedOrigins:
    env.NODE_ENV === "development"
      ? ["http://localhost:3000", "http://127.0.0.1:3000"]
      : undefined,
  database: drizzleAdapter(getDb(), {
    provider: "pg",
  }),
  emailAndPassword: {
    enabled: true,
  },
  advanced: {
    database: {
      // Align every Better Auth primary key with docs/database-schema.md.
      generateId: "uuid",
    },
  },
  plugins: [
    organization({
      creatorRole: "owner",
      allowUserToCreateOrganization: true,
    }),
  ],
});
