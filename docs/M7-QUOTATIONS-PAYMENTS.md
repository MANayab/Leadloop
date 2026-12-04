# M7 — Quotations, invoices and payment status

**Status:** Merged; Product Owner acceptance review pending. This milestone adds a manual lead-to-payment record workflow; it does not process or move money.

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
- Number allocation is transactional and gapless: a rolled-back transaction consumes no number. Do not allocate a number outside the transaction or persist sequence advancement when document creation rolls back.
- These are approved hardening requirements; they are not implemented in the merged M7 baseline yet.

## Included workflow

1. Create a draft quotation from a lead with item descriptions, integer quantities, unit prices, optional discount, tax rate and validity date.
2. Calculate subtotal, discount, tax and total on the server using integer paise and documented half-up tax rounding.
3. Mark a draft quotation as sent. A sent quotation becomes immutable; the UI provides copyable text, not outbound messaging.
4. Record accepted or rejected status manually. An accepted quotation can be converted to one invoice.
5. Copy quotation items and totals into immutable invoice-item snapshots.
6. Record multiple manual partial payments against an invoice.
7. Derive invoice payment state as unpaid, partially paid or paid. Outstanding = invoice total − sum of recorded payments.
8. Reject overpayment and payment against void invoices. A payment record is append-only.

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
- Payments are append-only manual records. No refund, reversal or deletion workflow is included in M7.

## Security and UX

- Every read/write uses the server-only DAL, fresh organization membership, explicit organization predicates and Zod validation.
- Client-provided organization, role, currency totals, paid totals and balance are never authority.
- Generic errors; no customer identity or payment reference in logs.
- Mobile-first 360px layout, 44px targets, accessible labels, and loading/empty/error states.
- No CSV export in M7 (M8), no PDF generation, no AI, no accounting/payment integration, no subscription enforcement and no WhatsApp API.
- M7 supports INR only. Currency selection and multi-currency precision are deferred.

## Automated acceptance

- Exact paise parsing/formatting and tax rounding.
- Negative, malformed, excessive and over-precision amounts rejected.
- Discount cannot exceed subtotal; line quantities and item counts are bounded.
- Quote snapshot stability and sent/accepted immutability.
- One accepted quote converts to one invoice; copied invoice items/totals are stable.
- Multiple partial payments calculate exact balances; overpayment and payment on void invoice are rejected.
- Cross-tenant read/write denial across all financial tables.
- Empty-database migration, Drizzle snapshot, lint, typecheck, tests, Prettier and production build all pass on the exact PR head.

## Explicitly deferred

Payment processing, gateway integrations, refunds, credit notes, PDF generation, CSV exports, dashboard analytics, accounting integrations, multi-currency, AI, automatic expiry jobs, WhatsApp API/automation, multi-user collaboration enhancements, and subscription/plan enforcement.
