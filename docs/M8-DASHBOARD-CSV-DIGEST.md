# M8 — Dashboard, CSV and security email digest

**Status: product decisions finalized; application implementation not started.** The authoritative decisions are recorded in [docs/decisions.md — M8 final Product Owner decisions](decisions.md#m8--final-product-owner-decisions-confirmed-2026-12-04). This document summarizes the approved scope and implementation gates. It does not authorize implementation by itself.

## Approved sequence

1. Dashboard queries and DAL tests.
2. Dashboard UI.
3. CSV export.
4. Provider-agnostic email interface and security emails.
5. Digest builder and secret-protected invocation endpoint.

Each slice requires its own scoped PR, tenant-isolation tests and green CI on the exact PR head. No M8 work is included in this documentation PR.

## Dashboard

- Periods: Today, 7 days, 30 days, This month and Custom (maximum 366 days).
- Interpret periods and date boundaries in organization timezone; default to Asia/Kolkata until configured otherwise.
- Metrics: new leads; leads by status and source; overdue, due-today and completed follow-ups; quotations sent and accepted (count and paise value); lead-to-won conversion; invoiced total; payments received; outstanding balance; overdue invoices.
- INR only, using exact integer-paise arithmetic.
- Owners/admins see organization-wide data. Members see only assigned leads and follow-ups and receive no financial totals.
- Enforce role visibility in DAL predicates, not only in UI. Add indexes and tenant/role isolation tests.

## CSV export

- Owner/admin only; datasets: leads, follow-ups, invoices and payments.
- Allowlisted columns only; never include internal notes, secrets or authentication material.
- Maximum 10,000 rows. Invoice and payment exports require a date range. Limit five exports per organization per hour.
- Prefix a single quote to values beginning with =, +, -, @, tab or carriage return.
- UTF-8 with BOM, streamed response and generic filename.
- Audit actor, dataset, row count and timestamp; never log or retain exported content.
- No CSV import.

## Email and digest

- No provider, sender domain or provider-specific dependency selected.
- Provider-agnostic transport interface with development/console transport.
- Security messages only: password reset, email verification, password-changed notification and organization invitation. Keep plain and minimal; include no customer data.
- Weekly digest is opt-in, defaults off, owners/admins only, counts only.
- Build a digest builder and secret-protected endpoint. No scheduler, scheduled workflow, provider delivery or deployment in M8 scope.
- Keep secrets out of source, logs and responses; apply authorization and abuse controls.

## Security and acceptance gates

Every query, export and email-related operation must use server-side authorization and tenant isolation. Tests cover cross-tenant denial, role visibility, CSV allowlists, row/date/rate limits, formula-injection values, encoding/streaming, content-free audit records and digest opt-in/role restrictions. No customer PII or exported row contents in logs. CI must pass on the exact latest PR head.

See [the final decision record](decisions.md#m8--final-product-owner-decisions-confirmed-2026-12-04) for the full authoritative policy.
