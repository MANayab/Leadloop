# Roadmap

M0–M8 Slices A and B implementation is merged. This roadmap distinguishes merged implementation, manual/Product Owner acceptance and future work. It does not imply production readiness or launch approval.

## Milestone status

- **M0 — Repository and toolchain foundation:** Implemented and merged.
- **M1 — Architecture decisions and engineering guardrails:** Implemented and merged.
- **M2 — PostgreSQL and database foundation:** Implemented and merged.
- **M3 — Authentication and organizations:** Implemented and merged.
- **M3b — Tenant-safe auth and organization DAL:** Implemented and merged.
- **M4 — Mobile-first app shell and leads:** Implemented and merged.
- **M5 — Follow-ups and Today workflow:** Implemented and merged.
- **M6 — PWA foundation and installability:** Implementation merged; Android and iPhone device acceptance pending.
- **M7 — Quotations and payment status:** Baseline implementation (PR #20) and financial hardening (PR #27) are merged. The current verified `main` commit `f99bad14f303eb7673c7e06e7559e8dc955f585e` passed GitHub Actions Quality checks ([run #47666130269](https://github.com/MANayab/Leadloop/actions/runs/47666130269)). Product Owner acceptance remains pending; production acceptance remains pending.
- **M8 — Dashboard, CSV and security email digest:** Scope and final Product Owner decisions are recorded (PRs #22 and #25). Slice A dashboard queries/DAL (PR #29) and Slice B dashboard UI (PR #30) are merged. Slice B manual acceptance remains outstanding. Slices C (CSV export), D (provider-agnostic security emails) and E (opt-in digest builder plus protected invocation endpoint) are not implemented. Product Owner acceptance and production acceptance remain pending.
- **M9 — WhatsApp assisted mode:** Planned; not implemented.
- **M10 — Production hardening:** Planned; not implemented.

M7 closeout does not verify audit-reason redaction, M6 mobile device acceptance, or the reported onboarding stall at “Create your workspace”. The onboarding issue remains undiagnosed; no reproduction or resolution is recorded here.

## M8 Slice B manual acceptance

The Slice B manual checklist in [the M8 implementation record](M8-DASHBOARD-CSV-DIGEST.md#slice-b-manual-acceptance-outstanding) remains outstanding. No manual Product Owner acceptance or production acceptance is claimed.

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
