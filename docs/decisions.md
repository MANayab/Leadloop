# Product and architecture decisions

## Confirmed direction
- Leadloop is a working name for a free-first, premium-later, WhatsApp-first lead-to-payment CRM.
- Intended workflow: Enquiry → Lead → Follow-up → Quotation → Payment.
- Naming clearance, production hosting, email provider, WhatsApp Cloud API, payments and plan enforcement remain unapproved.

## ADR acceptance record — 2026-12-04
- ADR-0001 accepted: Better Auth Organization plugin; owner/admin/member baseline.
- ADR-0002 accepted: shared schema, organization_id on tenant-owned rows, server-only DAL; RLS deferred.
- ADR-0003 accepted scoped: Neon dev/staging only; production hosting undecided.
- ADR-0004 deferred: plan values are placeholders, not limits.
- ADR-0005 accepted scoped: security email only, provider deferred.
- ADR-0006 accepted scoped: assisted WhatsApp first; Cloud API deferred.
- ADR-0007 accepted scoped: working name only; clearance deferred.

## M4 — lead model and app shell (Product Owner confirmed 2026-12-04)

### Fields
- Required: name, trimmed length 1–120. All other business fields optional.
- Optional: phone, email, source, service_interest, estimated_value, notes, assigned_to, lost_reason.
- estimated_value is a non-negative integer in minor currency units (INR paise), safe-integer bounded.
- assigned_to must be an organization member.
- Source: whatsapp, call, walk_in, referral, social, website, other.
- Required system fields: UUID id, organization_id, created_by, created_at, updated_at, nullable archived_at.
- Mobile quick-add: name and phone only; remaining fields in an Add more expander.

### Status
- new, contacted, quoted, won, lost; enforced by PostgreSQL CHECK and Zod enum.
- Any transition is allowed; no strict pipeline.
- Follow-up reminders are M5, not a status.
- Archive via archived_at, never hard-delete; archived leads hidden by default.

### Phone and duplicates
- Phone optional. Preserve original text and store E.164 normalized version.
- Default country code is India (+91) until organization settings exist.
- No phone uniqueness constraint; index (organization_id, phone_normalized).
- Possible duplicate warning matches normalized phone within the current organization, links existing leads, and offers Save anyway.
- Duplicate detection never crosses organizations. Never log phone, email or notes.

### UI
- Mobile-first from 360px, 44px minimum touch targets.
- Bottom tabs Today placeholder, Leads, More; floating add-lead button.
- Loading, empty, error states; accessible labels and visible focus.
- Minimal sign-in/sign-up. First sign-in without an organization gets create-organization onboarding.
- Leads search by name or phone, status filter, cursor pagination, newest first.

### Security and tests
- All reads/mutations use server-only DAL; derive active organization from server session, recheck membership, explicit organization_id predicate.
- Zod validation and generic public errors; no raw DB errors.
- assigned_to validated against same organization.
- Tests prove User A cannot list/read/update/archive Org B leads, non-members get nothing, duplicates never cross organizations.
- Never log phone, email or notes.

## Open decisions
- Production hosting, observability, incident response and support.
- WhatsApp Business provider, consent/template management.
- Email provider, payments, plan packaging, retention and privacy policy.
