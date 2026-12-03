# Product and architecture decisions

## Confirmed direction

- Product name selected as a working name: Leadloop.
- Free-first SaaS direction with optional premium capabilities later.
- WhatsApp-first lead-to-payment workflow for small businesses and independent service providers.
- Intended workflow: Enquiry → Lead → Follow-up → Quotation → Payment.
- M0 is repository scaffolding only; no product features are approved in this milestone.

## Naming conflict — unresolved

A similarly named product/project, **LeadLoop CRM Automation**, is publicly listed by Sunbot Labs: https://sunbotlabs.com/projects. This is a naming-conflict signal, not a legal conclusion. Leadloop remains a working name only. Trademark, company-name, domain, social-handle, and app-store clearance have not been completed. Do not purchase or register branding assets until the Product Owner approves clearance work.

## Hosting — unresolved

Vercel's current Terms of Service restrict the Hobby plan to personal or non-commercial use: https://vercel.com/legal/terms#hobby-plan. Leadloop is intended as a commercial SaaS, so Vercel Hobby must not be assumed suitable for production. Compare Vercel Pro and alternative hosts, including total recurring cost, regional availability, data location, backups, and operational requirements before selecting hosting. No hosting or deployment is part of M0.

## Email — scope and limits unresolved

No email provider or sending plan has been selected. There is no universal sending quota: limits depend on the provider, plan, account verification, sender-domain reputation, and rate policy. Before selecting a provider, record its current daily/monthly quotas, per-second rate, verification requirements, overage policy, suppression handling, and transactional-email terms. Email sending is explicitly outside M0.

## WhatsApp — scope boundary

The product direction is WhatsApp-first, but M0 includes no WhatsApp SDK, API, provider, webhook, automation, or message sending. Future messaging must use an approved official WhatsApp Business Platform/provider integration, with documented opt-in/consent, template and policy compliance, webhook verification, opt-out handling, and provider pricing. Unofficial WhatsApp Web automation is not an approved approach. Provider selection and exact feature scope remain open.

## Branch-name deviation

The intended original M0 branch name was `feat/m0-foundation`. PR #1 currently uses `feat/m0-production-foundation`. This is a naming deviation only; the branch is retained to honor the instruction to correct the existing PR without creating another branch. No other branch is in scope.

## Open decisions — do not silently assume

- Database provider, hosting region, backups, and migration strategy.
- Authentication provider and account recovery model.
- Tenant model, roles, and authorization boundaries.
- WhatsApp Business provider, onboarding, consent, template management, and pricing.
- Email provider, sending limits, deliverability, and cost.
- Payment provider, reconciliation, refunds, and payment status source of truth.
- Free-plan limits and premium packaging.
- Data retention, export, deletion, and privacy policy.
- Production hosting, observability, incident response, and support model.

## Decision process

Record context, options, trade-offs, selection, and consequences before implementing decisions that affect customer data, recurring cost, security, or vendor lock-in.
