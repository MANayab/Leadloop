# Architecture

## Current foundation

- Next.js App Router with React Server Components by default.
- TypeScript strict mode.
- Tailwind CSS v4 for the application shell.
- Zod schemas at input boundaries.
- Server-only environment access in `src/lib/env.ts`.
- Vitest for deterministic unit tests.

## Current limitations

The dashboard is a static preview with in-file sample records. It has no persistence, user identity, tenant boundary, server actions, API routes, or external integrations. Do not use it to store or process real customer information.

## Target system boundaries

The intended product workflow is Enquiry → Lead → Follow-up → Quotation → Payment. Before implementing persistent workflows, select and document:

1. Database and migration strategy.
2. Authentication and session management.
3. Tenant isolation and authorization model.
4. Audit logging and data retention.
5. WhatsApp provider, consent, templates, and webhook verification.
6. Payment provider and reconciliation model.

## Engineering rules

- Validate all untrusted input on the server.
- Enforce tenant ownership in every data access path.
- Keep provider credentials server-side.
- Make webhook handlers idempotent and verify signatures.
- Never trust client-supplied prices, ownership, or payment state.
- Add tests for authorization boundaries and tenant isolation before shipping data features.
