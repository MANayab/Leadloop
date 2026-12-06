# Changelog

All notable changes are documented here. This changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Before 1.0.0, breaking changes may occur; alpha versions are not production stability guarantees.

## [Unreleased]

### Added

- M8 Slice A dashboard metrics schema, timezone-aware period resolution and tenant/role-scoped DAL (PR #29).
- M8 Slice B dashboard page and period selector, role-specific views, loading/error boundaries, query parsing and signed paise formatting (PR #30).
- Professional README and documentation index covering product status, architecture, tenancy, security, development, testing and governance.
- Explicit local environment instructions, including shell-export requirements for Drizzle Kit.
- Pull request and exact-head squash-merge process documentation.

### Changed

- M6 documentation distinguishes merged implementation from pending Android/iPhone acceptance.
- M8 dashboard Slices A and B are merged (PRs #29 and #30); CSV export, security emails and the opt-in digest remain unimplemented, with Slice B manual acceptance outstanding.
- Security guidance consolidated into one canonical docs/security.md file; duplicate docs/SECURITY.md removed.
- M7 financial hardening (PR #27) recorded as merged; Product Owner and production acceptance remain separate and pending.

## [0.1.0-alpha.1] — draft, not published

### Added

- M0 repository, toolchain and CI foundation.
- M1 architecture decisions and engineering guardrails.
- M2 PostgreSQL schema, Drizzle migrations and plan catalogue foundation.
- M3 authentication and organization membership.
- M3b server-only organization DAL, tenant authorization and security tests.
- M4 mobile-first app shell and organization-scoped lead management.
- M5 follow-up scheduling and Today workflow.
- M6 PWA installability foundation and privacy-safe static offline shell.
- M7 quotation, invoice snapshot and manual partial-payment baseline.

### Security

- Organization-scoped data access, Zod validation, role enforcement and generic authorization errors.
- PostgreSQL integration coverage for cross-tenant and non-member access.

### Notes

- Draft changelog entry only. No Git tag or GitHub Release has been created.
- The product remains pre-release, uses an uncleared working name and is not deployed.
- M6 real-device acceptance and M7 Product Owner acceptance remain pending.
- M7 financial hardening and M8 dashboard Slices A/B are merged; M8 Slices C/D/E remain unimplemented and Slice B manual acceptance is outstanding.
- M9 WhatsApp assisted mode and M10 production hardening are not implemented.
