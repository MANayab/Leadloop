# Architecture

## M0 foundation

- Next.js App Router with React Server Components by default.
- Strict TypeScript configuration.
- Tailwind CSS v4.
- Server-only environment parsing with Zod.
- ESLint flat configuration and Prettier.
- Vitest for the foundation test.
- GitHub Actions CI with read-only repository permissions.

## M0 boundary

The home route is a static placeholder only. This milestone contains no product UI, sample data, persistence, authentication, tenant model, API routes, server actions, or third-party integrations.

## Future design decisions

Before introducing customer data or workflows, document and review:

1. Database and migration strategy.
2. Authentication and session management.
3. Tenant isolation and authorization.
4. Audit logging, retention, export, and deletion.
5. Messaging and email provider boundaries.
6. Payment provider and reconciliation.
7. Hosting, backups, observability, and incident response.

## Engineering rules

- Validate untrusted input on the server.
- Enforce tenant ownership in every data access path.
- Keep provider credentials server-side.
- Verify webhook signatures and make handlers idempotent.
- Never trust client-supplied prices, ownership, or payment state.
- Add authorization and tenant-isolation tests before shipping data features.
