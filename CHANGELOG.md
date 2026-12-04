# Changelog

All notable changes are documented here.

This changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Before 1.0.0, breaking changes may occur; alpha versions are not production stability guarantees.

## [Unreleased]

### Added

- Draft quotations, invoice snapshots and append-only partial payment tracking (M7).
- Follow-up scheduling, Today workflow, snooze and lead lifecycle cancellation (M5).
- PWA manifest, install icons, privacy-safe static caching and offline fallback (M6).
- Professional repository documentation, contribution templates and pre-launch planning.

## [0.1.0-alpha.1] - Unreleased draft

### Added

- M0 repository, toolchain and CI foundation.
- M1 architecture decisions and engineering guardrails.
- M2 PostgreSQL schema, Drizzle migrations and plan catalogue foundation.
- M3 authentication and organization membership.
- M3b server-only organization DAL, tenant authorization and security tests.
- M4 mobile-first app shell and organization-scoped lead management.

### Security

- Organization-scoped data access, Zod validation, role enforcement and generic authorization errors.
- PostgreSQL integration coverage for cross-tenant and non-member access.

### Notes

- Draft release entry only. No Git tag or GitHub Release has been created.
- The product is pre-release, uses an uncleared working name and is not deployed.
- Follow-ups, PWA, quotations, payment status, WhatsApp integration and production hardening are not included.
