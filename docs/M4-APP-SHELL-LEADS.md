# M4 — Mobile-first app shell and leads

**Status:** Implementation in progress; product-owner decisions confirmed 2026-12-04.

## Scope

- Authenticated mobile-first shell from 360px with 44px touch targets.
- Bottom tabs Today placeholder, Leads, More; floating add-lead action.
- Minimal sign-in/sign-up and first-organization onboarding.
- Lead create, list, read, update and archive.
- Quick-add name/phone; Add more optional fields.
- Name/phone search, status filter, newest-first cursor pagination.
- Organization-scoped possible duplicate warning with save-anyway behavior.
- PostgreSQL constraints, Zod validation, server-only tenant DAL and integration tests.

Full field, lifecycle, phone, duplicate, UI and security decisions are recorded in docs/decisions.md.

## Out of scope

- Follow-up reminders and Today workflows (M5), quotations, invoices, payments, WhatsApp automation, email sending.
- Billing, plan enforcement, analytics, imports/exports, production deployment.

## Acceptance

- Migrations apply from empty PostgreSQL and Drizzle metadata matches.
- Tests prove cross-tenant list/read/update/archive isolation, non-member denial and duplicate isolation.
- Lint, typecheck, tests, formatting and production build pass on exact PR head.
- Manual review covers 360px, keyboard navigation, focus and loading/empty/error states.
