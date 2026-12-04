![Leadloop (working name) — CRM workflow](docs/assets/readme-header.svg)

# Leadloop (working name)

A mobile-first, free-first CRM foundation for small businesses and independent service providers who need a clear path from enquiry to payment tracking.

Small teams can lose enquiries across chats, notebooks and spreadsheets. Leadloop is being built to keep the customer journey visible: capture a lead, plan the next follow-up, prepare a quotation and track payment progress.

**Status:** pre-release, working name, not deployed. The name is not cleared for trademark, domain, company-name or app-store use. No public service is offered.

[![CI](https://github.com/MANayab/Leadloop/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MANayab/Leadloop/actions/workflows/ci.yml)

## Workflow

**Enquiry → Lead capture → Follow-up → Quotation → Payment tracking**

| Capability                               | Status                        |
| ---------------------------------------- | ----------------------------- |
| Authentication and sessions              | Done (M3)                     |
| Organizations and membership roles       | Done (M3/M3b)                 |
| Lead capture, list, search and archive   | Done (M4)                     |
| Follow-ups and Today workflow            | Done (M5)                     |
| PWA and installability                   | Merged; device checks pending |
| Quotations and payment status            | Done (M7)                     |
| Dashboard, CSV and security email digest | Planned (M8)                  |
| WhatsApp assisted workflow               | Planned (M9)                  |
| Production hardening                     | Planned (M10)                 |

“Done” means merged implementation and automated checks, not completed production, accessibility or device acceptance review.

## Quick start

Requirements: Node.js 24+, pnpm 12.26.0 and PostgreSQL 16+.

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
# Set DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET locally.
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000. The app is intentionally noindex and is not deployed. See [Development](docs/development.md) for details.

## Scripts

| Command             | Purpose                          |
| ------------------- | -------------------------------- |
| `pnpm dev`          | Start Next.js development server |
| `pnpm dev:webpack`  | Development server using Webpack |
| `pnpm build`        | Production build                 |
| `pnpm start`        | Start production build locally   |
| `pnpm lint`         | ESLint                           |
| `pnpm typecheck`    | TypeScript checks                |
| `pnpm test`         | Vitest                           |
| `pnpm format`       | Format with Prettier             |
| `pnpm format:check` | Check formatting                 |
| `pnpm db:migrate`   | Apply Drizzle migrations         |
| `pnpm db:seed`      | Seed plan catalogue              |

## Project structure

```text
.github/       CI and contribution templates
docs/          Architecture, decisions, security and plans
drizzle/       SQL migrations and Drizzle metadata
scripts/       Repository and database scripts
src/app/       Next.js App Router
src/lib/       Server-only auth, DAL and database modules
tests/         Unit and PostgreSQL integration tests
```

## Documentation

- [Product](docs/product.md) · [Architecture](docs/architecture.md) · [Security](docs/security.md)
- [Testing](docs/testing.md) · [Development](docs/development.md) · [Roadmap](docs/roadmap.md)
- [Decisions](docs/decisions.md) · [ADRs](docs/adr/) · [Contributing](CONTRIBUTING.md)
- [Releasing](docs/releasing.md) · [Draft alpha notes](docs/releases/v0.1.0-alpha.1.md)
- [SEO/AEO/GEO launch plan](docs/launch/seo-aeo-geo-plan.md) · [M6 PWA plan](docs/M6-PWA.md) · [M6 device checklist](docs/M6-PWA-TEST-CHECKLIST.md) · [M7 quotation and payment scope](docs/M7-QUOTATIONS-PAYMENTS.md) · [M8 planning](docs/M8-DASHBOARD-CSV-SECURITY-EMAILS.md)

## Governance

Leadloop is pre-release and not deployed. Hosting, pricing, privacy terms, integrations and launch dates remain subject to review. **All rights reserved; no open-source licence has been selected.** See [NOTICE](NOTICE).
