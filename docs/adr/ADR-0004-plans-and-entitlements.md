# ADR-0004: Free and Pro plans and entitlements

- **Status:** Deferred — plan limits and entitlement policy remain placeholders
- **Date:** 2026-12-04
- **Decision owner:** Product Owner
- **Scope:** Placeholder commercial model and enforcement design only

## Context

Leadloop is free-first with optional paid capabilities. Exact limits, price and packaging have not been validated with customers. Limits below are placeholders for Product Owner review, not promises, market research or current product capabilities.

## Proposed placeholder plan table

<small>All values are **PLACEHOLDERS**. They must not be presented publicly or encoded into product code until approved.</small>

| Entitlement                |          Free (placeholder) |                    Pro (placeholder) |
| -------------------------- | --------------------------: | -----------------------------------: |
| Organizations per user     |                           1 |                                    3 |
| Members per organization   |                           2 |                                   10 |
| Active leads               |                         100 |                                2,000 |
| Monthly quotations         |                          20 |                                  500 |
| Follow-up reminders        |            Unlimited in-app |                     Unlimited in-app |
| Data export                |                 CSV, manual |                   CSV + full history |
| Activity history retention |                     90 days |                              2 years |
| Custom fields              |                           3 |                                   20 |
| Email digest               |             1 weekly digest |                      Daily or weekly |
| WhatsApp                   |          Assisted mode only |         Assisted mode only initially |
| Cloud API automation       |                Not included | Not included in initial Pro proposal |
| Support                    | Community/email best effort |  Priority email (capacity-dependent) |

**Estimate:** No price is proposed in this ADR because willingness-to-pay and support cost have not been validated. Do not infer a price from competitor pricing.

## Options

1. **Hard caps:** Block creation when a limit is reached. Clear and predictable, but can frustrate users and create support burden.
2. **Soft caps with grace:** Warn before the cap and permit limited overage. Better continuity, but introduces metering and billing complexity.
3. **Usage-based billing:** Charge per unit. Flexible but conflicts with the initial simple free-first positioning and increases billing complexity.

## Recommendation

Begin with hard caps for scarce resources (members, active leads, monthly quotations) and no cap for low-cost core behavior (in-app reminders), subject to PO approval. Display usage and explain the next step before the user hits a cap. Provide a fair path to export data and avoid trapping customers at plan limits.

## Enforcement design

**Recommendation — server-side entitlement service:**

- Store the current plan and entitlement version on the organization, not in client-controlled state.
- Resolve plan from trusted billing/subscription records; never accept plan or quota values from a request payload.
- Define a central typed entitlement registry with units, limits, reset windows and feature flags.
- On every create operation for a limited resource, execute an atomic server-side check and reservation/increment in the same database transaction as the create. Prevent concurrent requests from exceeding a cap.
- Apply equivalent checks to bulk imports, API endpoints, background jobs, Server Actions and internal admin tools.
- For monthly counters, define timezone, period boundaries, idempotency and retry semantics explicitly. Store event/usage rows or safe counters with auditability.
- Enforce reads/exports and premium feature access separately; create limits alone do not implement a complete entitlement system.
- Return a stable machine-readable limit error and show current usage, limit and reset/upgrade explanation.
- Never delete or hide existing customer data after downgrade. Define read-only/export behavior and retention before launch.
- Add tests for exact boundary, concurrent create, duplicate retry, plan change, billing webhook delay, reset boundary, failed transaction rollback and forged client plan values.

## Trade-offs and consequences

- Hard caps are easy to explain but require transactional correctness and a graceful upgrade path.
- Usage counters can drift if they are updated outside the create transaction.
- Downgrade behavior and grandfathering need explicit policy.
- These are proposed business rules only; no billing, counters or code are introduced.

## Product Owner decision and consequences

**Deferred:** The Free and Pro table remains a non-binding placeholder. No numeric limit, price, entitlement, hard-cap policy, downgrade behavior or support promise is approved for implementation or public communication. The product remains free-first, but commercial packaging requires customer validation and a separate explicit decision.

**Consequences:** M3 and subsequent milestones must not enforce the sample organization/member/lead/quotation limits or expose them as customer promises. Any temporary plan catalogue values remain clearly marked as placeholders. Entitlement enforcement, billing, usage counters and upgrade flows stay out of scope until the limits and policy are approved.

1. Approve or change each placeholder limit?
2. Should Free include one organization and two members, or should solo use be the only free case?
3. Which metric is the value driver: active leads, total leads, users, quotations, or monthly activity?
4. What price, billing interval, GST/invoicing requirements and refund/cancellation rules should be researched?
5. What is the downgrade grace period and data export policy?

## Sources

- No external competitor price or capability claim is used to justify the placeholder limits.
- [Next.js authentication guide](https://nextjs.org/docs/app/guides/authentication) — server-side validation and DAL guidance; accessed 2026-12-04.
