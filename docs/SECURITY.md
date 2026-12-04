# Security

## Implemented foundation

- Better Auth owns authentication sessions and organization membership.
- Better Auth uses UUID identifiers aligned with `docs/database-schema.md`.
- The App Router auth endpoint is handled by a Node.js Route Handler at `/api/auth`.
- Session resolution and active-organization membership verification are server-only.
- The organization DAL validates input with Zod, checks current membership for each operation, scopes tenant reads/writes by the requested organization, and enforces owner/admin/member boundaries.
- DAL failures use non-enumerating generic messages. Never return raw PostgreSQL constraint errors or distinguishable tenant-existence errors to a client.
- Production requires `BETTER_AUTH_URL` and a `BETTER_AUTH_SECRET` of at least 32 characters. Keep real secrets in the deployment secret store, never in source or CI YAML.
- PostgreSQL-backed tests exercise distinct users and organizations, including cross-tenant read/write denial, non-member denial, and role restrictions.

## Tenant isolation requirements

- A client-provided organization ID is only a requested resource selector, never proof of authorization.
- Every tenant-owned query and mutation must include an explicit organization predicate and be preceded by server-derived membership and role checks.
- Never expose an unscoped generic repository method.
- Owner may manage admin/member assignments. Admin may manage ordinary members but cannot grant admin or change/remove an owner. Member cannot administer membership.
- Every future Server Action, Route Handler, background job, import/export and webhook must repeat authorization at the data boundary.
- PostgreSQL RLS remains deferred. The DAL and cross-tenant tests are mandatory regardless.

## PostgreSQL constraint side channels

PostgreSQL foreign-key and unique-constraint checks can bypass row-level security to preserve referential integrity. Distinguishable constraint outcomes can disclose information about otherwise invisible rows. Keep tenant-scoped constraints tenant-scoped where appropriate and map all constraint/database failures to generic public errors. See [ADR-0002](adr/ADR-0002-tenant-isolation.md).

## Before production

- Add rate limits and abuse controls for sign-in, sign-up, password reset and invitation flows.
- Decide email verification, recovery, MFA/passkeys, session lifetime and revocation policy.
- Define audit events and data retention/deletion procedures.
- Verify messaging and payment webhook signatures and idempotency.
- Review dependency, build and supply-chain risks.
- Publish privacy disclosures and incident-response procedures.

## Reporting

Do not include secrets, access tokens, customer records or personal data in public issues. Report suspected vulnerabilities privately to the repository owner.
