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

The merged M7 baseline tests cover integer-paise calculations, quotation and invoice snapshots, partial payments, overpayment rejection, void behavior and cross-tenant denial. Product Owner acceptance is still pending.

The M7 hardening draft PR adds automated tests for the following; CI and review must pass on its exact final head before these controls are considered merged:

- Race-safe, gapless per-organization quotation (`QTN-YYYY-YY-NNNN`) and invoice (`INV-YYYY-YY-NNNN`) numbering by document type and financial year; organization timezone determines the 1 April–31 March boundary. Verify rollback reuse and concurrent creation.
- Payment idempotency: replaying the same idempotency key must not create a second payment or alter the balance twice; conflicting reuse must be rejected safely.
- Payment reversal: full/partial reversal rows, owner/admin authorization, mandatory reason, immutable original payment history and database-protected append-only audit events.
- Concurrent-payment integration test: submit two independent payments concurrently against an invoice whose remaining balance can accept only one; verify no overpayment, no lost update and correct persisted ledger/balance.
- Prove no customer PII, payment references or secrets appear in captured logs for success and failure paths.

## M8 acceptance gates

Use [the final M8 decisions](decisions.md#m8--final-product-owner-decisions-confirmed-2026-12-04). Tests must cover dashboard tenant/role visibility, members receiving no financial aggregates, CSV allowlists/formula escaping/row/date/rate limits, content-free audit events, security email scope and digest opt-in/role restrictions. Each implementation slice needs tenant-isolation tests and green exact-head CI.

## Manual acceptance

Record device, browser, commit SHA, steps and result. Do not treat a local smoke test as Product Owner acceptance or production readiness. The [2026-12-04 local smoke test](acceptance/2026-12-04-local-smoke-test.md) is limited to one Android phone/browser.
