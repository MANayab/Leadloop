# ADR-0003: Database and commercial hosting

- **Status:** Accepted (scoped) — Neon for development/staging; production hosting deferred
- **Date:** 2026-12-04
- **Decision owner:** Product Owner
- **Scope:** Provider evaluation and cost model only; no infrastructure or deployment

## Context

Leadloop is intended to become a commercial SaaS. The M0 repository is a Next.js App Router application with no database or deployment. The free-first product model makes predictable infrastructure cost important, but a free development tier must not be mistaken for a production SLA, backup plan or commercial hosting entitlement.

## Database options

### A. Neon Postgres

**Verified:** Neon Free currently includes 100 CU-hours per project/month, 1 GB Postgres storage per project (20 GB account total), up to 2 CU autoscaling, scale-to-zero after five minutes and 5 GB public network transfer per project/month. Launch is usage-based with no monthly minimum; published rates include $0.106/CU-hour and $0.35/GB-month storage. [Neon plans](https://neon.com/docs/introduction/plans) and [Free-plan limits](https://neon.com/docs/introduction/plans) (accessed 2026-12-04).

**Trade-offs:** Attractive for a low-traffic MVP and staged scale-up; Free is not a production reliability commitment. Paid compute is metered, so connection behavior, idle scaling, storage, egress and restore history must be monitored. Confirm backup/PITR retention and support terms before production.

### B. Render Postgres

**Verified:** Render publishes managed PostgreSQL plans, including a paid entry tier currently shown at $6/month and larger tiers; compute and storage choices affect total cost. [Render pricing](https://render.com/pricing) (accessed 2026-12-04).

**Trade-offs:** Simpler fixed starting price for some workloads; verify region, backup/PITR retention, connection limits, disk sizing, maintenance behavior and production suitability before choosing.

## Hosting options

### Vercel

**Verified:** Vercel describes Hobby as for personal, non-commercial use and Pro as suitable for professional developers, freelancers and businesses. The current public pricing page lists Pro at $20/month and includes $20 of usage credit; additional usage and applicable taxes can change the bill. [Vercel pricing](https://vercel.com/pricing) (accessed 2026-12-04).

**Recommendation:** Do not host commercial Leadloop production on Hobby. Vercel Pro is a viable Next.js deployment option, but confirm per-seat billing, included usage, data region, observability, spend limits and current terms before approval.

### Render web service

**Verified:** Render publishes a $7/month entry paid web-service instance and separate Postgres pricing. [Render pricing](https://render.com/pricing) (accessed 2026-12-04).

**Trade-offs:** A viable alternative for hosting the web process and database in one provider ecosystem; verify Next.js runtime requirements, background job design, cold starts, region, backups and operational support. This ADR does not assert provider equivalence.

## Estimated early-production cost

**Estimate — USD/month, before taxes, domain, email, monitoring, support, backups not included in provider allowance, and variable egress:**

| Component           |                 Low scenario |      Higher early-use scenario |
| ------------------- | ---------------------------: | -----------------------------: |
| Vercel Pro          |                          $20 |                            $20 |
| Neon Launch compute | 10 CU-hours × $0.106 = $1.06 | 250 CU-hours × $0.106 = $26.50 |
| Neon storage        |         1 GB × $0.35 = $0.35 |          10 GB × $0.35 = $3.50 |
| **Subtotal**        |             **about $21.41** |               **about $50.00** |

**Estimate assumptions:** One production project, one primary database compute, no additional paid branches, no read replicas, storage at stated levels, and modest traffic. Neon rates are source-verified; the usage volumes are illustrative estimates, not forecasts or plan guarantees. Taxes, egress above allowance, restore history, logging, domain, email, support and any separate worker/queue service are excluded. The total is not a quote.

A Render alternative could begin with a $7/month web service plus a $6/month paid Postgres instance, or about $13/month before storage/compute upgrades and other services; this is an estimate based on published starting tiers, not a recommendation or full production quote.

## Recommendation

**Recommendation:** Keep Neon Postgres as the leading database candidate and evaluate Vercel Pro versus Render as hosting candidates. Do not select production vendors until a load profile, data-region requirement, backup/restore objective, support expectations and actual monthly budget are approved. Use a paid commercial plan for production.

## Consequences

- The database schema, migration tooling, pooling and backup strategy must be portable PostgreSQL-first.
- Budget alerts and usage dashboards are required before onboarding real customers.
- A restore drill and documented RPO/RTO are production launch gates.
- No database, account, deployment or provider subscription is created in this milestone.

## Accepted decision and consequences

**Accepted:** Use Neon Postgres for development and staging environments. Keep schema, migrations and data access PostgreSQL-first and portable.

**Deferred:** No production database/provider or application host is selected. No public deployment is authorized. Production region, backups/PITR, restore objectives, support, spend limits and commercial hosting plan require a separate decision supported by current provider terms and a restore drill.

**Consequences:** M3 may target Neon development/staging configuration without creating or provisioning an account through this ADR PR. Credentials must remain outside the repository. Production infrastructure and public deployment remain blocked until separately approved.

1. Approve Neon as preferred Postgres candidate?
2. Prefer Vercel Pro or Render for commercial hosting?
3. What monthly infrastructure ceiling and acceptable per-active-organization cost should govern the free plan?
4. What are required region, backup retention, RPO/RTO and support expectations?

## Sources

- [Neon plans and pricing](https://neon.com/docs/introduction/plans) — official pricing and limits; accessed 2026-12-04.
- [Neon Free-plan limits](https://neon.com/docs/introduction/plans) — official allowance details; accessed 2026-12-04.
- [Vercel pricing and plan positioning](https://vercel.com/pricing) — official; accessed 2026-12-04.
- [Render pricing](https://render.com/pricing) — official; accessed 2026-12-04.
