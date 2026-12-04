# M4 — Mobile-first app shell and leads

**Status:** Draft scope; implementation and product-owner review pending.

## Goal

Deliver the first usable, authenticated Leadloop workspace on top of the M3b authentication and organization-security foundation. The first vertical slice is a mobile-first application shell and tenant-scoped lead management.

## In scope

### Application shell
- Authenticated workspace layout with clear navigation and organization context.
- Mobile-first behavior from 360px wide, with touch targets of at least 44px.
- Responsive desktop layout without making desktop the primary design target.
- Accessible labels, keyboard navigation, visible focus, semantic landmarks, and screen-reader-friendly status messages.
- Explicit loading, empty, validation, success, and recoverable error states.
- Sign-in/sign-out entry points using the existing Better Auth integration; no client-side authorization assumptions.

### Leads vertical slice
- Create, list, view, and update a lead within the active organization.
- Initial fields should remain minimal and evidence-driven: contact/person or business name, phone/contact detail, source, status, notes, and timestamps. Final required/optional fields and enum values need product-owner confirmation before schema implementation.
- List/search/filter behavior must remain bounded and usable on small screens.
- Lead status changes and edits must be validated server-side with Zod.
- Persist tenant-owned lead records with UUID identifiers and a non-null `organization_id`.
- Every read and write must use server-derived organization context, re-check membership, and include an explicit organization predicate through the server-only DAL.
- Members may use the lead workflow; administrative membership controls remain in M3b and must not be mixed into lead permissions.

## Explicitly out of scope

- Follow-up reminders/tasks, quotations, invoices, payment collection or reconciliation.
- WhatsApp Cloud API, automated messaging, email delivery, push notifications.
- Subscription enforcement, billing, plan limits, analytics/telemetry, imports/exports.
- Production deployment, custom domains, and production hosting decisions.
- Fine-grained custom permissions or changes to the M3b role model.

## Security and data requirements

- Never trust client-provided user IDs, organization IDs, roles, plan values, ownership, or lead status transitions.
- Resolve the authenticated session on the server and verify active-organization membership for each operation.
- Keep database access in server-only modules; do not import database clients into Client Components.
- Use tenant-scoped constraints and generic public errors; never expose raw database or constraint errors.
- Do not return records across organizations, including through search, counts, filters, mutations, or error differences.
- Avoid logging personal lead data or contact details.
- Store timestamps as UTC `timestamptz`; do not store INR money in this milestone.

## Required tests and acceptance checks

- Tenant isolation: User A cannot list, search, view, update, or otherwise infer Org B leads.
- Non-members receive no lead data and cannot mutate leads.
- Authenticated member can create and manage leads only in the verified active organization.
- Unauthenticated requests are rejected server-side.
- Invalid input and invalid status transitions are rejected with safe, generic responses.
- Duplicate/edge-case contact handling is explicitly specified and tested before enforcement is added.
- Database migrations apply from an empty PostgreSQL database in CI.
- Unit/integration tests cover every validation, authorization, and state-transition rule.
- Lint, typecheck, tests, formatting, and production build pass on the exact PR head.
- Manual responsive/accessibility review covers 360px mobile, tablet, desktop, keyboard-only use, and empty/error/loading states.

## Decisions required before implementation

- Confirm the minimal lead fields and which fields are required.
- Confirm the initial lead status lifecycle and allowed transitions.
- Confirm whether duplicate phone numbers are allowed within one organization.
- Confirm whether a lead can exist without a phone number (for walk-ins/referrals).
- Confirm whether the first release needs a dashboard summary or only a lead list.

Until these decisions are approved, keep schema choices reversible and do not add speculative fields or plan enforcement.
