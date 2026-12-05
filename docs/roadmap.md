# Roadmap

M0–M7 implementation is merged. This roadmap distinguishes merged implementation, manual/Product Owner acceptance and future work. It does not imply production readiness or launch approval.

## Milestone status

- **M0 — Repository and toolchain foundation:** Implemented and merged.
- **M1 — Architecture decisions and engineering guardrails:** Implemented and merged.
- **M2 — PostgreSQL and database foundation:** Implemented and merged.
- **M3 — Authentication and organizations:** Implemented and merged.
- **M3b — Tenant-safe auth and organization DAL:** Implemented and merged.
- **M4 — Mobile-first app shell and leads:** Implemented and merged.
- **M5 — Follow-ups and Today workflow:** Implemented and merged.
- **M6 — PWA foundation and installability:** Implementation merged; Android and iPhone device acceptance pending.
- **M7 — Quotations and payment status:** Baseline implementation (PR #20) and financial hardening (PR #27) are merged. The verified `main` commit `1c22e8e1b8fa900658410105871ab6e419bd57c3` passed its GitHub Actions CI run. Merge and CI success do not constitute Product Owner acceptance or production acceptance; those remain separate.
- **M8 — Dashboard, CSV and security email digest:** Scope and final Product Owner decisions are recorded and merged (PRs #22 and #25). Application implementation is pending and is not authorized by this roadmap entry.
- **M9 — WhatsApp assisted mode:** Planned; not implemented.
- **M10 — Production hardening:** Planned; not implemented.

M7 closeout does not verify audit-reason redaction, M6 mobile device acceptance, or the reported onboarding stall at “Create your workspace”. The onboarding issue remains undiagnosed; no reproduction or resolution is recorded here.

## Recorded local smoke test — not acceptance

A local smoke test was reported on 2026-12-04 against PR #20 head e5c99449c3c0336e6de97d01229f90c083b67280, not current main. It is test evidence only; it does not close M6 device acceptance, M7 Product Owner acceptance or production readiness.

See [2026-12-04 local smoke test](acceptance/2026-12-04-local-smoke-test.md).

## Milestone sequence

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

A milestone is complete only when approved scope is implemented, migrations apply from an empty database where relevant, automated tests cover security and behavior, formatting and production build pass on the exact PR head, and the PR is merged under repository governance. Manual device and Product Owner acceptance remain explicit where required. No launch date is committed.
