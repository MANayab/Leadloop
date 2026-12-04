# M8 — Dashboard, CSV and security email digest

**Status:** Planning only. No M8 application behavior is implemented by this document.

## Approved boundaries

- M8 is the roadmap milestone for a tenant-scoped dashboard, CSV export and one optional security email digest.
- Reuse the existing organization membership model and server-only DAL. Do not add collaboration or multi-workspace administration features.
- Plan catalogue values remain placeholders. Do not enforce subscription limits or present the 100-active-lead target as an enforced quota.
- Email is limited to security-related transactional messages and one optional digest, as scoped in ADR-0005. No email provider or delivery policy is selected.
- No new dependencies without the Product Owner's exact batched `pnpm add -E` command.
- No deployment, public launch, tags or releases.

## Candidate workstreams

### Dashboard

The dashboard must be organization-scoped and mobile-first. The actual metrics, date windows, filters and role visibility remain unapproved. Do not assume revenue forecasts, conversion benchmarks, staff rankings or third-party analytics.

### CSV export

CSV export must be generated server-side after fresh membership/role checks and explicit organization predicates. The export entities, columns, date formats, maximum row count, role access, and whether archived leads or financial records are included remain unapproved. CSV import is not in scope.

Any CSV field that can contain user-entered text must be protected against spreadsheet formula injection. Never export another organization's data. Do not log exported customer data or file contents.

### Security email and optional digest

ADR-0005 accepts transactional email only for account/security events and one optional digest. In-app reminders remain the primary operational reminder channel. Do not email every lead follow-up by default. Security messages take priority over digest delivery.

The digest is optional; its content, recipients, cadence, opt-in/preferences and retention are unresolved. Weekly was proposed in ADR-0005 but is not a final commitment. Provider selection is also deferred: Resend is a candidate only, not an approved provider. Sender domain, quotas, delivery delay, retry/fallback expectations and bounce/suppression handling require explicit approval. Do not add provider credentials or attempt delivery until provider and sender-domain decisions are approved. Any provider adapter must be server-only, rate-limited, idempotent, auditable and suppression-aware.

Do not send marketing, sales or per-lead follow-up emails as part of this milestone.

## Security and acceptance gates

- Every dashboard query and export uses the server-only DAL, fresh membership/role checks, Zod validation and explicit `organization_id` predicates.
- Tests prove User A cannot read or export Org B data.
- Tests cover export column allowlists, row limits, formula-injection values, and empty exports.
- No phone numbers, email addresses, lead notes, payment references or exported row contents in logs.
- Email events must not disclose another tenant's activity. Delivery must use a provider and policy explicitly approved before implementation.
- Mobile layout, keyboard/screen-reader labels, loading/empty/error states and 44px targets remain required.
- CI must pass on the exact latest PR head, including empty-database migration verification where schema changes, tests, Prettier and production build.

## Decisions required before implementation

1. Which dashboard metrics and time windows are required, and which roles may see organization-wide aggregates?
2. Which records and columns should CSV export include (leads, quotations, invoices, payments, or a narrower subset), and should archived records be included?
3. What export row limit and date/time format should apply?
4. Which security events belong in the digest, who receives it, and should it be daily or weekly?
5. What digest content, cadence, opt-in/preferences and recipients should apply? ADR-0005's weekly cadence is a proposal only.\n6. Which email provider and sender-domain policy should be used? Provider choice must include current pricing, limits, verification and suppression behavior. Resend remains a candidate only.

Until these decisions are recorded in `docs/decisions.md`, M8 remains a planning draft and no application implementation should begin.
