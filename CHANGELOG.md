# Changelog

All notable changes are documented here. This changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Before 1.0.0, breaking changes may occur; alpha versions are not production stability guarantees.

## [Unreleased]

### Added

- Professional README and documentation index covering product status, architecture, tenancy, security, development, testing and governance.
- Explicit local environment instructions, including shell-export requirements for Drizzle Kit.
- Pull request and exact-head squash-merge process documentation.

### Changed

- M6 documentation distinguishes merged implementation from pending Android/iPhone acceptance.
- M8 documentation records finalized Product Owner decisions and marks application implementation as pending.
- Security guidance consolidated into one canonical docs/security.md file; duplicate docs/SECURITY.md removed.
- M7 acceptance and outstanding hardening gaps clarified without claiming they are implemented.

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
- M7 hardening is not implemented; M8 application work is pending.
- M9 WhatsApp assisted mode and M10 production hardening are not implemented.
