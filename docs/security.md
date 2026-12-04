# Security

## Tenant isolation model

Leadloop uses a shared PostgreSQL schema with `organization_id` on tenant-owned rows. Every read and mutation passes through a server-only DAL, verifies current organization membership and role, and includes an explicit organization predicate. This is the accepted approach in [ADR-0002](adr/ADR-0002-tenant-isolation.md).

The active-organization value is a selector, not proof of authorization. Never trust client-provided organization IDs, roles, plan keys, ownership, prices or payment state. Derive identity from the authenticated session and role from the current membership row.

### PostgreSQL RLS limitation

RLS is deferred and is not the current isolation mechanism. PostgreSQL foreign-key and unique-constraint integrity checks can bypass row-level security to preserve database integrity. Constraint success/failure can reveal information about rows hidden by RLS. Use tenant-scoped constraints where appropriate and generic error mapping even if RLS is introduced later. See [PostgreSQL row security documentation](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) and [ADR-0002](adr/ADR-0002-tenant-isolation.md).

## Authorization rules

- Every tenant-owned query and mutation includes an explicit `organization_id` predicate.
- Verify membership for every server action, route handler, page data request, import, export, webhook and background job.
- Derive roles from PostgreSQL membership records.
- Baseline roles: owner, admin and member.
- Members cannot administer organization membership.
- Admins may manage ordinary members but cannot grant admin or change/remove an owner.
- Only owners may assign admin privileges.
- UI visibility is never an authorization boundary.
- Composite tenant-scoped foreign keys protect cross-entity relationships.

## Data handling

- Never write phone numbers, email addresses, lead names, customer notes, message contents, access tokens or credentials to application logs.
- Log only operational metadata such as correlation ID, route category, result category and elapsed time. Do not attach customer payloads.
- Keep secrets in local environment files or a secret manager; never commit real values.
- Use synthetic test data. Do not include customer data in screenshots, fixtures, issues or CI output.
- Public errors must not disclose whether another tenant's record exists or expose SQL, constraint names or stack traces.

## Generic errors

Map authorization failures, missing tenant records and database constraint failures to safe generic messages. Keep detailed diagnostics server-side and scrubbed of customer data. Avoid distinguishable responses that enable identifier or constraint probing.

## Threat model

| Threat                          | Mitigation                                               | Test reference                      |
| ------------------------------- | -------------------------------------------------------- | ----------------------------------- |
| Forged organization ID          | Fresh membership check and tenant predicate              | M3b DAL integration tests           |
| Cross-tenant ID probing         | Tenant-scoped lookup and generic result                  | M3b and M4 isolation tests          |
| Member uses admin action        | Server-only role checks                                  | Organization DAL role tests         |
| Cross-tenant relation injection | Composite tenant constraints and parent ownership checks | ADR-0002 acceptance suite           |
| Constraint side channel         | Tenant-scoped unique keys and generic errors             | Database error mapping tests        |
| Sensitive data in logs          | Structured allowlist logging                             | Logging review checklist            |
| Forged or oversized input       | Zod schemas and database constraints                     | Validation unit tests               |
| Stolen session                  | Secure auth cookies; future rate limiting/MFA review     | Auth tests and production checklist |
| Malicious workflow/dependency   | Frozen lockfile and reviewed CI changes                  | GitHub Actions CI                   |
| Webhook replay                  | Future signature verification and idempotency            | Planned M9/M10 tests                |

## Production readiness gaps

Before production, complete rate limiting, recovery/MFA decisions, audit logging, retention/deletion, backup/restore, dependency review, privacy disclosures, incident response, webhook verification and independent security review. This project is pre-release and not deployed.


## Financial-record integrity (M7)

- Store INR values as integer paise in PostgreSQL BIGINT columns; never use binary floating-point arithmetic for totals or balances.
- Calculate line totals, discounts, tax and invoice totals in the server-only DAL. Ignore any client-supplied subtotal, tax, total, paid amount or balance.
- Snapshot quotation and invoice line-item descriptions, quantities and unit prices. Editing a lead or a later quotation must not rewrite an issued invoice.
- Record manual payments as append-only rows. Calculate outstanding balance from the invoice total minus recorded payments inside a transaction; lock the invoice row and reject overpayment.
- Tenant-scope every quotation, item, invoice and payment query and relationship. Use generic errors for cross-tenant IDs and constraint failures.
- Never log amounts together with customer identity, payment references, bank details or notes. M7 does not collect card/bank credentials or process payments.
