# M3b — Server-side authentication and organization security

This milestone completes the security foundation left by M3.

## Required implementation

- [ ] Generate and commit the Drizzle migration for Better Auth user, session, account, verification, organization, member, and invitation tables.
- [ ] Add the Better Auth Next.js `/api/auth` route handler.
- [ ] Add server-only session and active-organization helpers. Active organization context is not authorization proof.
- [ ] Add a server-only DAL. Every tenant-owned read and write must include an explicit organization scope derived from verified membership.
- [ ] Enforce ADR-0001 owner, admin, and member role rules in server-side operations.
- [ ] Validate all external inputs with Zod.
- [ ] Return generic errors that do not reveal tenant existence, membership, or database constraint outcomes.
- [ ] Add PostgreSQL-backed tests proving cross-tenant reads and writes are denied, non-members receive no data, and role restrictions are enforced.
- [ ] Confirm ADR-0002 documents that PostgreSQL foreign-key and unique-constraint checks can bypass row-level security and may leak information through distinguishable errors.

## Verification requirements

- Apply migrations to the CI PostgreSQL service.
- Run formatting, lint, typecheck, tests, and production build.
- Run tenant-isolation and role tests against PostgreSQL using distinct users and organizations.

## Explicit exclusions

No leads, M4 work, broad UI, or CRM feature implementation. Only minimal sign-in/sign-up pages may be added if needed to exercise authentication. No dependency additions without explicit approval.

## Merge gate

This is security-sensitive. Do not merge this PR. The user must explicitly approve with the exact phrase `approved, squash-merge` after CI is green on the latest PR head.
