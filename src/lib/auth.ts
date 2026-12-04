import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { organization } from "better-auth/plugins";

import { getDb } from "@/lib/db";

/**
 * Authentication and organization membership are provided by Better Auth.
 *
 * The Organization plugin's baseline roles are owner, admin, and member.
 * Leadloop's CRM-specific permissions remain independent and must be enforced
 * by the server-only DAL; an active organization is never authorization proof.
 */
export const auth = betterAuth({
  appName: process.env.APP_NAME ?? "Leadloop",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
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
