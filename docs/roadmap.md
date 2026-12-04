# Roadmap

Milestones describe the current plan, not delivery dates. M0–M7 implementation is merged; M7 Product Owner acceptance review remains pending. M6 real-device acceptance is pending. M8 planning scope is merged; implementation has not started.

| Milestone | Scope                                             | Status                                      |
| --------- | ------------------------------------------------- | ------------------------------------------- |
| M0        | Repository and toolchain foundation               | Done                                        |
| M1        | Architecture decisions and engineering guardrails | Done                                        |
| M2        | PostgreSQL and database foundation                | Done                                        |
| M3        | Authentication and organizations                  | Done                                        |
| M3b       | Tenant-safe auth and organization DAL             | Done                                        |
| M4        | Mobile-first app shell and leads                  | Done                                        |
| M5        | Follow-ups and Today workflow                     | Done                                        |
| M6        | PWA foundation and installability                 | Merged; device acceptance pending          |
| M7        | Quotations and payment status                     | Merged; Product Owner acceptance pending   |
| M8        | Dashboard, CSV and security email digest          | Planning scope merged; implementation pending |
| M9        | WhatsApp assisted mode                            | Planned                                     |
| M10       | Production hardening                              | Planned                                     |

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
