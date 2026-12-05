# Security model

**Status:** foundational controls are implemented; several production controls remain incomplete. This is the single canonical security reference.

## Implemented foundation

- Better Auth owns authentication sessions and organization membership; identifiers align with the UUID schema.
- The App Router auth endpoint is handled by a Node.js Route Handler at `/api/auth`.
- Session resolution and active-organization membership verification are server-only.
- The organization DAL validates input with Zod, checks current membership for each operation, scopes tenant reads/writes by organization and enforces owner/admin/member boundaries.
- DAL failures use non-enumerating generic messages. Raw PostgreSQL constraint errors and distinguishable tenant-existence errors must not reach clients.
- Production configuration requires a valid PostgreSQL `DATABASE_URL`, `BETTER_AUTH_URL` and `BETTER_AUTH_SECRET` of at least 32 characters.
- PostgreSQL tests cover distinct users and organizations, cross-tenant denial, non-member denial and role restrictions.

## Tenant isolation requirements

- A client-provided organization ID is a resource selector, never proof of authorization.
- Every tenant-owned query/mutation must include an explicit `organization_id` predicate and be preceded by server-derived membership and role checks.
- Never expose an unscoped generic repository method.
- Owner may manage admin/member assignments. Admin may manage ordinary members but cannot grant admin or change/remove an owner. Member cannot administer membership.
- Every future Server Action, Route Handler, background job, import/export and webhook must repeat authorization at the data boundary.
- PostgreSQL RLS is deferred. The DAL and cross-tenant tests remain mandatory.

## PostgreSQL constraint side channels

PostgreSQL referential-integrity checks, including foreign-key and unique-constraint checks, bypass RLS to preserve database integrity. Distinguishable constraint outcomes can disclose information about hidden rows. Keep tenant-scoped constraints tenant-scoped where appropriate and map database failures to generic public errors. See [ADR-0002](adr/ADR-0002-tenant-isolation.md).

## Input, errors and logs

- Validate untrusted input with Zod and enforce business invariants in the server-only DAL and database constraints.
- Do not expose raw SQL, constraint names, stack traces, hostnames or connection strings.
- Never log passwords, secrets, access tokens, session cookies, customer names, phone numbers, email addresses, lead/follow-up notes, payment references, financial row contents or CSV export contents.
- **Verification gap:** no automated test currently proves that PII cannot reach application logs. This rule is a documented requirement, not a verified guarantee.
- Use synthetic test data. Do not include customer data in screenshots, fixtures, issues, test output or CI logs.
- Prefer an explicit allowlist for operational event fields. Do not log request bodies, authentication headers, database URLs or provider credentials.

## Local secrets

Keep `.env.local` git-ignored and never commit real credentials. Never paste secrets or database connection strings into chats, issues or screenshots. If a secret or connection string is exposed, rotate it immediately and review for unauthorized use.

## Financial-record integrity (M7)

- Store INR values as integer paise in PostgreSQL BIGINT columns.
- Calculate line totals, discounts, tax and invoice totals in the server-only DAL. Ignore client-supplied subtotal, tax, total, paid amount or balance.
- Snapshot quotation and invoice line-item descriptions, quantities and unit prices.
- The application only inserts original payment rows; it never updates or deletes them. Database-level immutability for original payment rows is not enforced.
- Payment reversals are separate insert-only records; PostgreSQL triggers reject UPDATE/DELETE on reversal rows and financial audit events.
- **Retention/deletion gap:** append-only financial history currently blocks organization deletion (audit/reversal foreign keys plus mutation-rejecting triggers) and blocks user deletion while the user is referenced as an audit actor or reversal creator. There is no approved retention schedule, anonymization process, archival workflow or lawful-erasure exception yet. Do not describe this as a complete retention policy; product/legal review must define retention periods and compliant deletion/anonymization before production.
- Financial audit-event content and audit-reason redaction have not been independently verified as part of this closeout. Do not treat the intended exclusion of customer data or free-form reversal reasons as a verified guarantee.
- Calculate outstanding balance from invoice total minus recorded payments inside a transaction; lock the invoice row and reject overpayment.
- Tenant-scope every quotation, item, invoice and payment query and relationship.
- M7 financial hardening was merged in PR #27. GitHub Actions CI passed on verified `main` commit `1c22e8e1b8fa900658410105871ab6e419bd57c3`. This confirms the merge and automated CI result only; it is not production acceptance. Product Owner acceptance remains pending, and the audit-reason redaction verification gap above remains open.

## Reporting a vulnerability

Do not disclose suspected vulnerabilities in public issues. Avoid including secrets, access tokens, customer records or personal data in reports.

**Security contact:** to be defined.

## Additional acceptance items — not verified

- M6 Android and iPhone device acceptance remains pending.
- The reported onboarding stall at “Create your workspace” has not been reproduced or diagnosed; no fix or resolution is claimed.

## Production readiness gaps — not completed

Rate limits and auth abuse controls; final account recovery/MFA/session policy; complete append-only audit-event policy and retention/deletion; webhook signature and replay protection; production dependency/supply-chain review; privacy disclosures and data-processing terms; backup/restore policy; monitoring/alerting; incident response; independent security review.
