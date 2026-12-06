# Testing strategy

## CI quality gates

Every pull request must pass the current GitHub Actions quality workflow on its exact latest head:

1. Frozen pnpm install.
2. PostgreSQL migrations from an empty ephemeral database.
3. Drizzle schema snapshot verification.
4. Plan catalogue seed.
5. ESLint.
6. Next.js type generation and TypeScript typecheck.
7. Vitest.
8. Prettier check.
9. Production build.

A green run on an earlier SHA does not verify a later commit.

## Local commands

    pnpm lint
    pnpm typecheck
    pnpm test
    pnpm format:check
    pnpm build

Database integration tests require a reachable PostgreSQL test database. CI creates an ephemeral PostgreSQL service and applies migrations before tests.

## Test layers

- Unit: validation schemas, normalization, business rules and pure utilities.
- DAL/integration: PostgreSQL with at least two organizations and separate memberships; verify authorization and tenant predicates.
- Migration: apply all migrations to an empty PostgreSQL database and verify schema.
- Build: type generation, lint, typecheck, format and production build.
- Manual acceptance: mobile layout, keyboard behavior, screen-reader labels, focus order, loading/empty/error states and touch targets. CI cannot prove real-device usability.

Use synthetic data only. Tests must not print customer contact details or notes.

## Tenant-isolation test matrix

| Actor                | Target                                      | Operation                             | Expected result           |
| -------------------- | ------------------------------------------- | ------------------------------------- | ------------------------- |
| User A, Org A member | Org A lead                                  | List/read permitted records           | Allow                     |
| User A, Org A member | Org B lead                                  | List/read by ID or guessed URL        | Deny or generic not-found |
| User A, Org A member | Org B lead                                  | Create/update/archive using Org B IDs | Deny                      |
| Non-member           | Any organization                            | Read or mutate tenant data            | Deny                      |
| Org member           | Own organization                            | Owner-only role assignment            | Deny                      |
| Org admin            | Ordinary member                             | Manage member within role rules       | Allow                     |
| Org admin            | Owner/admin role                            | Promote or change owner               | Deny                      |
| Org owner            | Own organization                            | Assign admin role                     | Allow                     |
| Multi-org user       | Other organization without fresh membership | Change client active-org context      | Deny                      |
| Any tenant actor     | Cross-tenant parent/child IDs               | Create relation                       | Reject with generic error |

Extend the matrix for every tenant-owned table and operation.

## M5 follow-up acceptance tests

Prove cross-tenant denial for follow-up reads/mutations; member assignment restrictions; one open follow-up per lead; lifecycle cancellation; Asia/Kolkata day boundaries; and migration from an empty database.

## M7 quotation and payment acceptance tests

M7 baseline implementation (PR #20) and financial hardening (PR #27) are merged. The current `main` commit `f99bad14f303eb7673c7e06e7559e8dc955f585e` has a successful GitHub Actions Quality checks run ([#47666130269](https://github.com/MANayab/Leadloop/actions/runs/47666130269)). This records merged code and automated CI only. Product Owner acceptance remains pending; production acceptance remains pending.

The merged automated coverage is maintained in:

- `tests/finance/financial-year.test.ts`: organization-timezone financial-year boundary and QTN/INV numbering format.
- `tests/finance/idempotency-key.test.ts`: UUID idempotency-key generation and uniqueness.
- `tests/finance/finance-dal.test.ts`: financial DAL authorization, tenant scoping, document/payment behavior, idempotency, reversals and transactional integrity.
- `tests/finance/financial-document-sequence-upgrade.test.ts`: historical sequence backfill and subsequent numbering after migration.
- `tests/finance/money.test.ts`: exact paise parsing/calculation and INR formatting; see the exact test map in [M7 documentation](M7-QUOTATIONS-PAYMENTS.md#automated-acceptance--test-to-requirement-map).

PostgreSQL-backed tests require a reachable database and run against CI's PostgreSQL service. A successful CI run is not Product Owner or production acceptance.

## M8 automated coverage — Slices A and B merged

The following test files exist on `main` and cover the merged M8 A/B implementation:

- `tests/dashboard/period.test.ts` (Slice A): period schema validation; preset and custom ranges; malformed/impossible dates; 366-day limit; future-date rejection; organization-local day/month/year boundaries; invalid timezones; half-open intervals; DST spring-forward/fall-back; ambiguous/nonexistent local midnight behavior.
- `tests/dashboard/dashboard-dal.test.ts` (Slice A): lead/follow-up metrics; owner/admin organization-wide results; member assignment filtering; quotation and financial aggregates; reversals; cross-organization isolation; removed/non-member denial; invalid clock/range handling; read-only behavior.
- `tests/dashboard/query.test.ts` (Slice B): default and preset query parsing; valid custom dates; unknown/repeated/missing/malformed parameters; reversed dates; delegation of future-date and maximum-range rules to the DAL.
- `tests/finance/money.test.ts` (Slice B change): Indian lakh/crore grouping; negative signed paise; canonical integer-string validation; zero/one paise; exact INR and tax calculations.

The current `main` commit `f99bad14f303eb7673c7e06e7559e8dc955f585e` has a successful GitHub Actions Quality checks run ([#47666130269](https://github.com/MANayab/Leadloop/actions/runs/47666130269)), including the Test and Format check steps. This is automated CI evidence for that SHA only; it does not establish Product Owner acceptance or production acceptance. Slice B's manual checklist remains outstanding.

Slices C (CSV export), D (provider-agnostic security email transport/messages) and E (opt-in digest builder/protected endpoint) are not implemented. Their approved acceptance requirements remain in [the M8 scope document](M8-DASHBOARD-CSV-DIGEST.md).

## M8 remaining acceptance gates

Slices C, D and E have not been implemented. When implemented, tests must cover CSV role denial, tenant isolation, allowlisted columns, row/date/rate limits, formula escaping, streaming/encoding and content-free audit records; security-email scope and safe transport behavior; and digest opt-in, owner/admin role restrictions, endpoint authorization and abuse controls. Each remaining slice requires its own scoped PR and green CI on its exact latest head.

## Manual acceptance

Record device, browser, commit SHA, steps and result. Do not treat a local smoke test as Product Owner acceptance or production readiness. The [2026-12-04 local smoke test](acceptance/2026-12-04-local-smoke-test.md) is limited to one Android phone/browser.
