# Product and architecture decisions

## Confirmed direction

- Product name: Leadloop (working name; trademark and domain clearance are not confirmed).
- Free-first SaaS direction with optional premium capabilities later.
- WhatsApp-first lead-to-payment workflow for small businesses and independent service providers.
- Primary workflow: Enquiry → Lead → Follow-up → Quotation → Payment.
- The product should be useful without requiring a paid plan.

## Open decisions — do not silently assume

- Database provider, hosting region, backups, and migration strategy.
- Authentication provider and account recovery model.
- Tenant model, roles, and authorization boundaries.
- WhatsApp Business provider, onboarding, consent, template management, and pricing.
- Payment provider, reconciliation, refunds, and payment status source of truth.
- Free-plan limits and premium packaging.
- Data retention, export, deletion, and privacy policy.
- Production hosting, observability, incident response, and support model.

## Decision process

Record the context, options, trade-offs, selected option, and consequences before implementing any decision that affects customer data, recurring cost, security, or vendor lock-in.
