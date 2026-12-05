# M7 — Quotations, invoices and payment status

**Status:** M7 baseline implementation (PR #20) and financial hardening (PR #27) are merged. GitHub Actions CI passed on verified `main` commit `1c22e8e1b8fa900658410105871ab6e419bd57c3`. This records merge and automated CI status only; it is not Product Owner acceptance, production acceptance, or authorization to process or move money. Product Owner acceptance remains pending. This milestone adds a manual lead-to-payment record workflow; it does not process or move money.

## Approved product baseline

- Quotations, invoices and multiple partial payments.
- INR default and exact decimal money, represented as integer paise.
- Initial product target: 100 active leads. This is not a plan-limit enforcement change.
- One workspace per user; reuse existing organization membership and server authorization without adding collaboration features.
- WhatsApp remains paste-to-lead only. No WhatsApp API, automation or message sending.

## Final numbering and transaction decisions (Product Owner confirmed 2026-12-04)

- Quotation number format: `QTN-2026-27-0001` (prefix `QTN`, financial-year label, four-digit sequence).
- Invoice number format: `INV-2026-27-0001` (prefix `INV`, financial-year label, four-digit sequence).
- The financial year runs from 1 April through 31 March; the sequence resets at the start of each financial year.
- Number allocation is scoped by organization, document type and financial-year start. The financial year is calculated from the organization timezone; the organization stores an IANA timezone (default `Asia/Kolkata`).
- Sequence advancement and document insertion occur in the same PostgreSQL transaction. A rollback reuses the number; concurrent requests cannot duplicate committed numbers.
- Existing quotation and invoice numbers are not rewritten by the hardening migration.
- Payment idempotency is mandatory. A retry with the same organization-scoped key and identical payload returns the original payment; reusing a key with a different payload is rejected.
- Full and partial payment reversals are separate immutable rows. Only owner/admin may reverse, and a non-empty reason is required.
- Financial audit events are append-only and protected against UPDATE/DELETE by PostgreSQL triggers.
- The financial hardening implementation was merged in PR #27. Its merge and passing CI do not establish production acceptance; Product Owner review remains pending.

## Included workflow

1. Create a draft quotation from a lead with item descriptions, integer quantities, unit prices, optional discount, tax rate and validity date.
2. Calculate subtotal, discount, tax and total on the server using integer paise and documented half-up tax rounding.
3. Mark a draft quotation as sent. A sent quotation becomes immutable; the UI provides copyable text, not outbound messaging.
4. Record accepted or rejected status manually. An accepted quotation can be converted to one invoice.
5. Copy quotation items and totals into immutable invoice-item snapshots.
6. Record multiple manual partial payments against an invoice.
7. Derive invoice payment state as unpaid, partially paid or paid. Outstanding = invoice total − sum of recorded payments.
8. Reject overpayment and payment against void invoices. Original payment rows are never modified by reversal; reversals are separate records.

## Data and integrity

- All financial values use PostgreSQL BIGINT integer paise; client inputs are decimal strings converted with exact BigInt arithmetic.
- The server recalculates every line and document total. Never trust client-supplied totals or payment balances.
- Tenant-owned quotation, item, invoice, invoice-item and payment rows include organization_id and use tenant-scoped relationships.
- Quote and invoice item descriptions, quantities and unit prices are snapshots; later lead edits cannot rewrite financial history.
- An accepted quotation may produce at most one invoice. A transaction and unique index enforce this.
- Payment recording locks the invoice row, calculates current paid/outstanding amounts and rejects overpayment atomically.
- No payment gateway or payment credentials are collected.

## Status model

- Quotation: draft → sent → accepted or rejected. A sent quotation cannot be edited.
- Invoice lifecycle: open or void. Payment state is derived from recorded payments (unpaid, partially paid, paid).
- Original payment rows are insert-only at the application layer. Full/partial reversals are separate append-only rows; no payment gateway or money movement is involved.

## Security and UX

- Every read/write uses the server-only DAL, fresh organization membership, explicit organization predicates and Zod validation.
- Client-provided organization, role, currency totals, paid totals and balance are never authority.
- Generic errors; no customer identity or payment reference in logs.
- Mobile-first 360px layout, 44px targets, accessible labels, and loading/empty/error states.
- No CSV export in M7 (M8), no PDF generation, no AI, no accounting/payment integration, no subscription enforcement and no WhatsApp API.
- M7 supports INR only. Currency selection and multi-currency precision are deferred.

## Automated acceptance — test-to-requirement map

The names below are the exact Vitest test titles. PostgreSQL integration tests run when `DATABASE_URL` is configured (including CI's PostgreSQL service); unit tests run without a database.

| Approved acceptance row                                                      | Exact automated test name                                                                   |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Exact paise parsing and formatting                                           | `parses and formats rupees without floating-point conversion`                               |
| Reject negative, malformed, over-precision and oversized amounts             | `rejects malformed, negative, over-precision and oversized values`                          |
| Parse percentage tax as integer basis points                                 | `parses percentage tax rates as integer basis points`                                       |
| Exact discount and half-up tax calculations                                  | `calculates discount and half-up tax exactly in paise`                                      |
| Reject discount above subtotal and invalid quantities                        | `rejects discount above subtotal and invalid quantities`                                    |
| Organization timezone controls April–March boundary                          | `uses the organization's timezone at the April boundary`                                    |
| Format April–March labels and QTN/INV numbers                                | `formats April–March financial year labels and document numbers`                            |
| Quotation snapshot, lifecycle and sent immutability                          | `creates, sends, accepts and converts an immutable quotation snapshot`                      |
| Accepted quotation converts to one invoice; invoice snapshot remains stable  | `creates, sends, accepts and converts an immutable quotation snapshot`                      |
| Multiple partial payments, exact balances and overpayment rejection          | `records partial payments exactly and rejects overpayment and void after payment`           |
| Reject payment against void invoice                                          | `allows voiding an unpaid invoice but prevents later payments`                              |
| Concurrent quotation numbering per organization                              | `allocates consecutive per-organization quotation numbers under concurrent creation`        |
| Concurrent invoice numbering per organization                                | `allocates invoice numbers consecutively under concurrent invoice creation`                 |
| Transaction rollback does not consume a sequence number                      | `rolls back a financial sequence increment with its transaction`                            |
| The 10,000th document fails with a generic public error and counter rollback | `rejects the 10,000th document with a generic error and rolls back the counter`             |
| Voiding an invoice does not reuse its document number                        | `does not reuse an invoice number after the invoice is voided`                              |
| Existing historical quotation/invoice numbers remain unchanged               | `preserves historical quotation and invoice numbers when allocating new documents`          |
| Identical payment idempotency retry returns original payment                 | `makes payment recording idempotent, serializes concurrent payments and appends reversals`  |
| Conflicting reuse of an idempotency key is rejected                          | `rejects conflicting reuse of a payment idempotency key`                                    |
| Concurrent payment recording serializes and prevents overpayment             | `makes payment recording idempotent, serializes concurrent payments and appends reversals`  |
| Full and partial reversal records are separate; reason is required           | `makes payment recording idempotent, serializes concurrent payments and appends reversals`  |
| Over-reversal is rejected without changing payment/reversal totals           | `rejects over-reversal without changing the original payment or reversal total`             |
| Member cannot reverse; owner/admin can                                       | `rejects reversal attempts by a member and by a different tenant`                           |
| Cross-tenant reversal is denied                                              | `rejects reversal attempts by a member and by a different tenant`                           |
| Audit details contain no reversal reason or customer data                    | `makes payment recording idempotent, serializes concurrent payments and appends reversals`  |
| UPDATE and DELETE are rejected for both audit and reversal tables            | `rejects UPDATE and DELETE on both append-only financial tables`                            |
| Cross-tenant financial read/write/reversal denial                            | `prevents User A from reading or mutating Org B financial records`                          |
| Payment idempotency key generation works on plain HTTP LAN origins           | `uses getRandomValues and returns a valid UUID without requiring secure-context randomUUID` |
| Separate payment attempts receive distinct idempotency keys                  | `generates distinct keys for separate payment attempts`                                     |

### Verified by migration/code review, not a standalone migration-upgrade test

- Migration `0005` does not update quotation or invoice document-number columns; existing values are left in place.
- The 10,000th number attempt throws the same generic `Invalid request.` error used for invalid requests; the transaction rolls the attempted counter increment back.
- Audit-reason redaction and the absence of sensitive data in audit details have not been independently verified as part of this documentation closeout. Treat this as an open verification item; do not infer it from the merge or CI result.
- The browser key generator uses Web Crypto `getRandomValues`, not `crypto.randomUUID()`. The former is available in insecure contexts, including ordinary HTTP LAN origins in supported browsers.
- Append-only retention is a deliberate current limitation: organization deletion is blocked by the audit/reversal foreign keys and append-only triggers; user deletion is blocked while referenced by audit/reversal actor fields. No retention, anonymization or lawful-erasure workflow exists yet. This is documented as a retention/deletion gap, not a complete legal retention policy.

A database-backed test result is meaningful only when the PostgreSQL integration suite actually ran; skipped integration tests are not acceptance evidence.

## Explicitly deferred

Payment processing, gateway integrations, refunds, credit notes, PDF generation, CSV exports, dashboard analytics, accounting integrations, multi-currency, AI, automatic expiry jobs, WhatsApp API/automation, multi-user collaboration enhancements, and subscription/plan enforcement.
