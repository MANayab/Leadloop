# Documentation index

This index is the starting point for project documentation. Feature status and Product Owner decisions should be read from the current roadmap and decision record; older planning notes do not override those sources.

## Start here

- [README](../README.md) — product overview, milestone status, setup and contribution entry point.
- [Product overview](product.md) — intended users, problem, workflow and product boundaries.
- [Roadmap](roadmap.md) — implementation and acceptance status by milestone.
- [Final product and architecture decisions](decisions.md) — authoritative decisions, including final M8 scope.

## Engineering

- [Architecture](architecture.md) — system boundaries, request flow, tenancy and financial records.
- [Security model](security.md) — implemented controls, tenant-isolation requirements and outstanding risks.
- [Environment setup](environment.md) — required variables and local database configuration, including Drizzle CLI behavior.
- [Development guide](development.md) — toolchain, commands and branch synchronization.
- [Testing strategy](testing.md) — CI gates, test layers and tenant-isolation coverage.
- [Database schema conventions](database-schema.md) — PostgreSQL, migrations, tenancy and money representation.
- [Contributing](../CONTRIBUTING.md) — feature-branch and PR expectations.
- [Merge and approval process](merge-process.md) — exact-head CI and explicit squash-merge authorization.
- [Release process](releasing.md) — owner-controlled release gates; no automatic publication.

## Milestones and acceptance

- [M6 PWA foundation](M6-PWA.md) — merged implementation scope and pending device acceptance.
- [M6 device acceptance checklist](M6-PWA-TEST-CHECKLIST.md) — manual Android/iPhone verification.
- [M7 quotations and payments](M7-QUOTATIONS-PAYMENTS.md) — merged baseline and acceptance gates.
- [M8 dashboard, CSV and email digest](M8-DASHBOARD-CSV-DIGEST.md) — final approved scope; implementation pending.
- [2026-12-04 local smoke-test record](acceptance/2026-12-04-local-smoke-test.md) — local M7 smoke test, not Product Owner acceptance.

## Decisions and planning

- [Architecture decision records](adr/) — scoped technology and product decisions.
- [Changelog](../CHANGELOG.md) — merged changes and unreleased work.
- [SEO/AEO/GEO launch plan](launch/seo-aeo-geo-plan.md) — planning only; no launch authorization.
- [Draft alpha release notes](releases/v0.1.0-alpha.1.md) — draft only; no tag or GitHub Release.

## Current unresolved launch gates

Production hosting, privacy terms, monitoring/alerting, backups and restore objectives, incident response, and legal/name clearance are not completed. See [README](../README.md#unresolved-and-not-completed), [security model](security.md#production-readiness-gaps--not-completed) and [release process](releasing.md).
