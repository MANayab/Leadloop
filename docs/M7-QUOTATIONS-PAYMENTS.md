# M7 — Quotations and payment status

**Status:** Planning draft. No schema, UI, API or payment integration is authorized by this document.

## Outcome

Extend the lead-to-payment workflow so a team can prepare a customer quotation, track its lifecycle and record payment progress without turning Leadloop into a payment processor.

## Proposed user journey

1. Open a lead and create a quotation.
2. Add one or more line items, quantities and prices.
3. Review totals and share or export a customer-facing quotation.
4. Record customer acceptance, rejection or expiry.
5. Record payment status and amounts received against the accepted quotation.
6. See outstanding balance and history on the lead.

This is a proposed workflow, not a final product decision. Do not implement until the Product Owner confirms the decision points below.

## Boundaries

- Leadloop records quotation and payment status; it does not collect, hold, route or process money.
- No payment gateway, UPI intent, bank connection, card processing or financial account integration is included unless separately approved.
- No automatic WhatsApp/email sending is included; M9 messaging scope remains separate.
- No tax, GST, invoice-compliance or accounting claims should be made until requirements are confirmed.
- All quotation, line-item and payment records must be organization-scoped and authorized server-side.
- Money must use exact decimal-safe representation; do not use JavaScript floating-point arithmetic for persisted totals.
- Preserve an auditable history for quotation status and payment adjustments; do not silently overwrite financial history.

## Decisions required before implementation

These are intentionally left open rather than inferred:

- Whether quotations are immutable revisions or editable drafts with version history.
- Required customer-facing fields, numbering format and organization-level numbering rules.
- Whether line items support tax, discounts, shipping, units and rounding; exact currency policy and default.
- Whether quotations can be partially accepted, duplicated or converted to a final invoice.
- Supported quotation outputs (print/PDF/download) and whether customer sharing is manual-only.
- Quotation states and allowed transitions, including expiry and cancellation.
- Payment recording model: single/partial/multiple payments, payment methods, reference fields, refunds and corrections.
- Whether payment status is manually recorded only and which roles may add or correct entries.
- Whether payments are associated with a quotation, a lead, or both.
- Retention, audit, privacy and export expectations for financial records.

## Security and acceptance principles

- Derive organization and actor identity from the authenticated server context; never trust client-supplied organization, role or creator IDs.
- Every read/write must include explicit organization scope and fresh membership/role authorization.
- Validate all inputs with the existing Zod pattern and return generic public errors.
- Test cross-tenant read/write denial, role restrictions, valid state transitions, totals/rounding, concurrent updates and empty-database migrations.
- Avoid logging customer phone/email, notes, quotation contents or payment references.
- No new dependencies without the Product Owner's exact batched `pnpm add -E` command.

## Out of scope until separately approved

Payment processing, automated collections, recurring billing, subscriptions, tax advice, accounting integrations, customer messaging, online checkout and production deployment.
