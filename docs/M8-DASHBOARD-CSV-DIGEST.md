# M8 — Dashboard, CSV and security email digest

**Status: Slices A and B are merged; Slices C, D and E are not implemented.** The authoritative decisions are recorded in [docs/decisions.md — M8 final Product Owner decisions](decisions.md#m8--final-product-owner-decisions-confirmed-2026-12-04). This document records merged implementation and the remaining approved scope. Merge and automated CI do not constitute Product Owner acceptance or production acceptance; both remain pending. Slice B manual acceptance is outstanding.

## Approved sequence

1. **Slice A — Dashboard queries and DAL tests (merged, PR #29).** Added the period schema/resolver and server-only metrics DAL. It reads the organization timezone after a fresh membership check, uses half-open local-day boundaries, keeps owner/admin and member response types separate, runs no financial queries for members, returns paise as decimal integer strings, and reads in a read-only REPEATABLE READ transaction.
2. **Slice B — Dashboard UI (merged, PR #30).** Added the dashboard page, period selector, owner/admin and member views, loading/error boundaries, query parser, and exact signed paise formatting. The Today page gained a Dashboard link; the app shell and bottom navigation were not changed.
3. **Slice C — CSV export (not implemented).**
4. **Slice D — Provider-agnostic email transport and security emails (not implemented).**
5. **Slice E — Opt-in digest builder and secret-protected invocation endpoint (not implemented).**

Each remaining slice requires its own scoped PR, tenant-isolation tests and green CI on the exact PR head. The approved C/D/E scope below matches the final Product Owner decision record: CSV export; provider-agnostic security emails; and an opt-in, counts-only digest builder with a protected invocation endpoint.

## Merged implementation and acceptance status

- **Merged code:** Slices A and B are merged in PRs [#29](https://github.com/MANayab/Leadloop/pull/29) and [#30](https://github.com/MANayab/Leadloop/pull/30).
- **Automated CI:** GitHub Actions Quality checks succeeded for current `main` commit `f99bad14f303eb7673c7e06e7559e8dc955f585e` ([run #47666130269](https://github.com/MANayab/Leadloop/actions/runs/47666130269)).
- **Product Owner acceptance:** pending; the Slice B manual checklist below is not marked accepted.
- **Production acceptance:** pending; no deployment or production-readiness claim is made.

### Known timezone edge case

PR #30 records that `InvalidInputError` can also arise from a misconfigured organization timezone. The DAL validates the stored timezone and raises that error; the dashboard page catches it and displays the same generic invalid-period message used for invalid date selections. The current UI therefore does not distinguish a timezone configuration problem from an invalid reporting period.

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

## Slice B manual acceptance — outstanding

PR #30's manual checklist remains uncompleted. Verify and record device/browser and exact commit SHA for each item; do not infer acceptance from merge or CI:

- [ ] Dashboard link visible on Today for owner, admin and member.
- [ ] `/dashboard` defaults to 30 days; all presets and a custom range work.
- [ ] Invalid period URL shows the inline error and recovery link.
- [ ] Member sees no quotation or finance content.
- [ ] Layout at 320, 375, 640 and desktop widths; no horizontal scrolling; touch targets at least 44px.
- [ ] Keyboard navigation and visible focus.
- [ ] Finance panel amounts render correctly.
- [ ] Loading state is announced; error-boundary retry works.

## Security and acceptance gates

Every query, export and email-related operation must use server-side authorization and tenant isolation. Tests cover cross-tenant denial, role visibility, CSV allowlists, row/date/rate limits, formula-injection values, encoding/streaming, content-free audit records and digest opt-in/role restrictions. No customer PII or exported row contents in logs. CI must pass on the exact latest PR head.

See [the final decision record](decisions.md#m8--final-product-owner-decisions-confirmed-2026-12-04) for the full authoritative policy.
