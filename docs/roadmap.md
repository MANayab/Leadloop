# Roadmap

M0–M7 implementation is merged. This describes implementation status, not Product Owner acceptance or a production launch.

| Milestone | Scope                                             | Status |
| --------- | ------------------------------------------------- | ------ |
| M0        | Repository and toolchain foundation               | Implemented |
| M1        | Architecture decisions and engineering guardrails | Implemented |
| M2        | PostgreSQL and database foundation                | Implemented |
| M3        | Authentication and organizations                  | Implemented |
| M3b       | Tenant-safe auth and organization DAL             | Implemented |
| M4        | Mobile-first app shell and leads                  | Implemented |
| M5        | Follow-ups and Today workflow                     | Implemented |
| M6        | PWA foundation and installability                 | Implemented; Android/iPhone device acceptance pending |
| M7        | Quotations and payment status                     | Implementation merged (PR #20); Product Owner acceptance pending |
| M8        | Dashboard, CSV and security email digest          | Planning merged (PR #22); implementation pending |
| M9        | WhatsApp assisted mode                            | Planned |
| M10       | Production hardening                              | Planned |

## Recorded local smoke test — not acceptance

A local smoke test was reported on 2026-12-04 against the PR #20 head commit, not current `main`. It is recorded as test evidence only; it does not close M6 device acceptance or M7 Product Owner acceptance.

See [2026-12-04 local smoke test](acceptance/2026-12-04-local-smoke-test.md).

## Milestone sequence

This dependency diagram shows the planned order; later work starts only after the preceding milestone is reviewed and merged.

```mermaid
flowchart TD
  M0[M0 Foundation] --> M1[M1 Architecture]
  M1 --> M2[M2 Database]
  M2 --> M3[M3 Authentication]
  M3 --> M3B[M3b Tenant security]
  M3B --> M4[M4 Leads app]
  M4 --> M5[M5 Follow-ups and Today]
  M5 --> M6[M6 PWA]
  M6 --> M7[M7 Quotations and payments]
  M7 --> M8[M8 Dashboard and CSV]
  M8 --> M9[M9 WhatsApp assisted mode]
  M9 --> M10[M10 Hardening]
```

## Release gates

A milestone is complete only when approved scope is implemented, migrations apply from an empty database where relevant, automated tests cover security and behavior, formatting and production build pass on the exact PR head, and the PR is merged under repository governance. Device and accessibility acceptance checks remain explicit where required. No launch date is committed.
