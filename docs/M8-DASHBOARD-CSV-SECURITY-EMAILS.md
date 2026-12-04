# M8 — Dashboard, CSV export and security email

**Status:** planning draft only. No M8 application behavior or email provider integration is implemented by this document.

## Confirmed milestone scope

M8 follows M7 and contains only:

1. A tenant-scoped dashboard.
2. CSV export.
3. Security-only transactional email plus one optional digest.

The milestone sequence remains M8 → M9 WhatsApp assisted mode → M10 production hardening. Each milestone has its own pull request, documentation, tests and completion report.

## Binding architecture and security constraints

- Keep the shared PostgreSQL schema and include `organization_id` on tenant-owned records.
- All reads and writes use server-only DAL functions with explicit tenant predicates and fresh membership/role checks.
- Validate inputs with Zod; do not trust client-supplied organization, identity, role or plan data.
- Return generic public errors. Do not put phone numbers, email addresses, notes, message content or other personal data in logs.
- Keep the existing owner/admin/member baseline; no new team-collaboration or fine-grained permission system.
- Mobile-first layouts, accessible labels and controls, loading/empty/error states, and 360px/44px touch-target baseline remain required.
- No new dependencies without the Product Owner's exact `pnpm add -E package@version` command in one batched message.
- No deployment, provider account, sender-domain setup, secrets, tags, releases or repository-settings changes in M8.

## Dashboard — decisions still required

The approved scope says "dashboard" but does not yet specify:

- Which metrics are shown (for example lead counts, follow-up workload, quotation totals or invoice balances).
- Whether there are date-range filters, status/source filters or assigned-member filters.
- Which roles can see organization-wide totals versus their own records.
- Whether metrics use calendar dates in `Asia/Kolkata` or a later organization-configured timezone.
- Whether the dashboard is the default landing page or a separate destination.

Do not treat examples in this document as approved metrics or filters.

## CSV export — decisions still required

The approved scope is export, not import. The following are not yet specified:

- Exportable datasets: leads, follow-ups, quotations, invoices, payments, or a narrower subset.
- Column allowlists, inclusion of phone/email/notes, and whether financial data is exportable.
- Filters, date ranges, assignment scope and export limits.
- Whether exports are available to members or restricted to owners/admins.
- Filename and date/time conventions.

Security baseline for implementation: export only records the current user is authorized to access; enforce organization scoping on the server; neutralize spreadsheet formula prefixes; correctly quote/escape CSV fields; never log exported rows or generated CSV content. No bulk import is included.

## Security email and digest — confirmed boundary

ADR-0005 accepts:

- Transactional email only for account/security events.
- One optional digest.
- Email is not the primary operational reminder channel; in-app reminders remain primary.
- Do not email every lead follow-up by default.
- Security messages take priority over digest delivery.

Still deferred and requiring Product Owner approval:

- Exact security event triggers and templates.
- Digest content, cadence and opt-in/preferences behavior. Weekly was proposed in ADR-0005 but is not a final commitment.
- Provider selection. Resend is only a candidate, not an approved provider.
- Sender domain, quotas, delivery delay, retry/fallback expectations and bounce/suppression handling.

Do not add provider credentials or attempt delivery until provider and sender-domain decisions are approved. Any eventual provider adapter must be server-only, rate-limited, idempotent, auditable and suppression-aware.

## Required tests and acceptance gates

- Dashboard and CSV queries prove User A cannot see Org B data.
- Member/owner/admin visibility matches the approved role rules; no client role or organization value is trusted.
- CSV tests cover tenant isolation, allowlisted columns, quoting/escaping, Unicode and formula-injection neutralization.
- Email tests cover security-event eligibility, digest opt-in, idempotency, rate limits and suppression once those policies are approved.
- Migration applies to an empty PostgreSQL database if M8 introduces schema changes.
- Zod validation, generic errors, no-PII logging and server-only DAL boundaries are tested.
- Prettier, lint, typecheck, tests and production build pass on the exact latest PR head.
- Do not mark M8 complete until the approved scope is implemented and merged.

## Explicit exclusions

No WhatsApp API or automation (M9), payment gateway, custody of funds, refunds, subscription enforcement, pricing, new collaboration roles, production deployment, marketing/analytics tracking, AI features or unapproved email provider integration.
