# Architecture

## Current foundation

- Next.js App Router with React Server Components by default.
- Strict TypeScript, Tailwind CSS v4, ESLint, Prettier and Vitest.
- PostgreSQL with Drizzle ORM and committed SQL migrations.
- Better Auth with Organization plugin; UUID identifiers for auth and organization records.
- Node.js Route Handler at `/api/auth`.
- Server-only session helpers and organization DAL.
- Zod validation and generic error boundaries for authorization-sensitive operations.
- CI provisions ephemeral PostgreSQL, applies migrations, and runs quality checks and integration tests.

## Authentication and authorization

- Resolve the authenticated session on the server.
- Treat active-organization context as untrusted until current membership is checked in PostgreSQL.
- Derive role from the organization membership row, never from a request payload or client state.
- Centralize organization data access in `src/lib/auth/organization-dal.ts`.
- Every tenant-owned query and mutation must carry an explicit organization predicate.
- Owner/admin/member are the baseline roles. The DAL enforces member read restrictions, admin member-management boundaries, and owner-only admin assignment.
- Route-level checks or hidden UI controls never replace DAL authorization.

## Tenant isolation

- Shared PostgreSQL schema with `organization_id` on tenant-owned rows.
- Composite tenant-scoped foreign keys and unique constraints where appropriate.
- PostgreSQL RLS is deferred; it is not a substitute for the DAL.
- PostgreSQL FK/unique integrity checks can bypass RLS. Generic errors are required to avoid constraint side channels.

## Current scope boundary

M3b completes authentication routing, session context, membership/role DAL primitives, migrations and PostgreSQL security tests. Leads, follow-ups, quotations, payment workflows, M4 UI and production deployment are outside this milestone. Only minimal sign-in/sign-up UI may be added later if required to exercise authentication.

## Engineering rules

- Validate untrusted input on the server with Zod.
- Enforce tenant ownership in every data access path.
- Keep provider credentials server-side.
- Verify webhook signatures and make handlers idempotent.
- Never trust client-supplied prices, ownership, active organization, role or payment state.
- Add authorization and tenant-isolation tests before shipping data features.
