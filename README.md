# Leadloop (working name)

**A mobile-first, free-first CRM foundation for small businesses and independent service providers.**

Leadloop is being developed around a practical lead-to-payment workflow: capture an enquiry, keep the next follow-up visible, prepare a quotation and track manually recorded payment progress. The intended product direction is WhatsApp-first, but the current application does not send WhatsApp messages or process payments.

> **Status:** pre-release, not deployed and not accepting customers. Leadloop is a working name only. Trademark, company-name, domain, social-handle and app-store clearance have not been completed.

[![CI](https://github.com/MANayab/Leadloop/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MANayab/Leadloop/actions/workflows/ci.yml)

## Who it is for

- **Owner-operators** who need a simple place to capture enquiries and remember the next action.
- **Small-business owners and admins** who coordinate leads and follow-ups across a team.
- **Team members** who work assigned leads and need a clear mobile workflow.

These are intended product personas, not claims from validated market research.

## Product workflow

**Enquiry → Lead → Follow-up → Quotation → Payment tracking**

## Feature status

“Implemented” means code has been merged and automated checks exist. It does not mean Product Owner acceptance, real-device acceptance or production readiness.

| Milestone | Scope                                                                                              | Current status                                                                                 |
| --------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| M0–M3b    | Repository foundation, architecture, PostgreSQL, authentication, organizations and tenant-safe DAL | Implemented and merged                                                                         |
| M4        | Mobile-first app shell and lead management                                                         | Implemented and merged                                                                         |
| M5        | Follow-ups and Today workflow                                                                      | Implemented and merged                                                                         |
| M6        | PWA manifest, installability and privacy-safe offline shell                                        | Implemented and merged; Android/iPhone device acceptance pending                               |
| M7        | Quotations, invoice snapshots and manual partial-payment tracking                                  | Implemented and merged; Product Owner acceptance pending; hardening not implemented.           |
| M8        | Dashboard, CSV export, security emails and optional digest                                         | Product decisions recorded; application implementation pending                                 |
| M9        | WhatsApp assisted mode                                                                             | Planned; not implemented                                                                       |
| M10       | Production hardening                                                                               | Planned; not implemented                                                                       |

### M7 hardening still pending

- Quotation numbers: `QTN-2026-27-0001` format.
- Invoice numbers: `INV-2026-27-0001` format.
- Financial year: 1 April through 31 March; both sequences reset each financial year.
- Number allocation: gapless and transactional; a rolled-back transaction consumes no number.
- Payments: idempotency is required for every payment.
- Reversals: full and partial reversals are allowed only to owner/admin, with a mandatory reason.

These are approved requirements, not implemented functionality.

See [roadmap](docs/roadmap.md) and [final product decisions](docs/decisions.md).

## Technology stack

- Application: Next.js 16.5.0 App Router, React/React DOM 19.3.1 and TypeScript 6.0.3.
- Styling: Tailwind CSS and `@tailwindcss/postcss` 4.3.5.
- Authentication: Better Auth 1.7.29 with Organization plugin.
- Data: PostgreSQL 16+ (CI service: PostgreSQL 16), Drizzle ORM 0.45.4 and Drizzle Kit 0.31.11.
- Validation: Zod 4.6.7.
- Tests: Vitest 5.1.2 with Vite 8.4.1, including PostgreSQL-backed integration tests.
- Tooling: Node.js 24+ (CI: 24), pnpm 12.26.0, ESLint 10.16.0 and Prettier 3.10.1.
- CI: GitHub Actions with an ephemeral PostgreSQL service.

Exact dependency versions are recorded in package.json and pnpm-lock.yaml.

## Architecture and tenancy

Leadloop is a Next.js application using server-side rendering and server-only data-access modules. PostgreSQL is the system of record. Drizzle schemas and reviewed SQL migrations define the database.

The current tenancy model is a shared PostgreSQL schema:
1. Tenant-owned rows carry an organization_id.
2. The server resolves the authenticated user through Better Auth.
3. The server-side data access layer rechecks current organization membership and role.
4. Tenant queries and mutations include explicit organization predicates.
5. Tenant relationships use organization-scoped foreign keys/constraints where applicable.
6. Client-supplied organization IDs, roles and financial values are never authorization or accounting authority.

PostgreSQL row-level security is deferred; it does not replace the DAL or tenant-isolation tests. See [architecture](docs/architecture.md), [security model](docs/security.md) and [ADR-0002](docs/adr/ADR-0002-tenant-isolation.md).

## Security and privacy principles

- Enforce authorization at the server-side data boundary, not only in the UI.
- Validate untrusted input and use generic public errors that do not reveal cross-tenant record existence or database details.
- Keep credentials out of source control, client bundles, logs and issue reports.
- Use synthetic test data; do not put customer PII in logs, screenshots, fixtures or CI output.
- Store M7 INR amounts as integer paise; manual payment records are not payment processing.
- Do not cache authenticated pages or customer data in the PWA offline cache.
- Treat privacy, security and production-readiness controls as unfinished until explicitly verified.

The current foundation is not a security certification or a guarantee of production readiness.

## Local development

### Prerequisites

- Node.js 24 or newer.
- pnpm 12.26.0.
- PostgreSQL 16 or compatible.
- Git.

Install and configure:

    pnpm install --frozen-lockfile
    cp .env.example .env.local

Set these local values in .env.local. Keep DATABASE_URL quoted so the file can be sourced by Bash/zsh:

    DATABASE_URL='postgresql://USER:PASSWORD@localhost:5432/leadloop_dev'

- DATABASE_URL — connection string for a local, non-production PostgreSQL database.
- BETTER_AUTH_URL — usually http://localhost:3000 for local development.
- BETTER_AUTH_SECRET — a randomly generated secret of at least 32 characters.

Never commit real credentials. The example secret is a placeholder and must be replaced.

### Run migrations and start the app

The Next.js runtime loads .env.local, but **Drizzle Kit does not load .env.local in this repository**. drizzle.config.ts reads process.env.DATABASE_URL directly. Export the variable into the shell before running database CLI commands.

Bash / zsh:

    set -a
    . ./.env.local
    set +a
    pnpm db:migrate
    pnpm db:seed
    pnpm dev

PowerShell:

    $env:DATABASE_URL = "postgresql://USER:PASSWORD@localhost:5432/leadloop_dev"
    pnpm db:migrate
    pnpm db:seed
    pnpm dev

Use your own local database credentials; do not paste real connection strings into chat, commits or logs. See [Environment setup](docs/environment.md).

Open http://localhost:3000.

### Useful commands

| Command           | Purpose                                                      |
| ----------------- | ------------------------------------------------------------ |
| pnpm dev          | Start the Next.js development server                         |
| pnpm dev:webpack  | Start development using Webpack (Termux/platform workaround) |
| pnpm build        | Create the production build using Webpack                    |
| pnpm start        | Run the production build locally                             |
| pnpm lint         | Run ESLint                                                   |
| pnpm typecheck    | Run TypeScript checks                                        |
| pnpm test         | Run Vitest                                                   |
| pnpm format       | Format files with Prettier (mutates files)                   |
| pnpm format:check | Check formatting without modifying files                     |
| pnpm db:migrate   | Apply committed Drizzle migrations                           |
| pnpm db:seed      | Seed the plan catalogue                                      |

## Tests and quality checks

Run the same core checks used by CI:

    pnpm lint
    pnpm typecheck
    pnpm test
    pnpm format:check
    pnpm build

Database integration tests require a reachable PostgreSQL test database. CI provisions an ephemeral PostgreSQL 16 service, applies migrations, verifies the generated Drizzle snapshot, seeds the plan catalogue, generates Next.js types, then runs lint, typecheck, tests, formatting check and the production build. The commands in this README map to scripts in `package.json`; CI invokes the same package scripts for quality checks. See [Testing](docs/testing.md).

## Repository structure

    .github/       GitHub Actions CI and repository templates
    docs/          Product, architecture, security, decisions and milestone documentation
    drizzle/       Committed SQL migrations and Drizzle metadata
    public/        Static assets and PWA files
    scripts/       Database seed and repository scripts
    src/app/       Next.js App Router pages, layouts and route handlers
    src/lib/       Server-only auth, database, validation and data-access modules
    tests/         Unit and PostgreSQL integration tests

## Contributing

Work on one feature branch and one scoped PR at a time. Never push directly to main. Keep dependencies, migrations, secrets, generated files and unrelated changes out of a PR unless explicitly approved. CI must pass on the exact latest PR head. Squash-merge requires the Product Owner's exact approval phrase: **“approved, squash-merge”**.

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [merge process](docs/merge-process.md).

## Unresolved and not completed

- **Production hosting and database provider:** no production host/provider selected and no deployment authorized.
- **Privacy terms and legal disclosures:** privacy policy, terms, data-processing disclosures and retention/deletion terms are not published or finalized.
- **Monitoring and alerting:** production observability, alert routing and operational ownership are not established.
- **Backups and recovery:** production backup policy, retention, restore testing and RPO/RTO are not established.
- **Incident response:** incident procedures, security escalation, customer notification and support processes are not finalized.
- **Legal/name clearance:** Leadloop remains a working name; trademark and other naming clearance are incomplete.

No public service is offered. No launch date, uptime, support SLA, pricing or production data-safety guarantee is claimed.

## Licence and name

The repository currently has no selected open-source licence; all rights are reserved. Do not assume permission to reuse, distribute or commercialize the code. Leadloop is a working name pending a trademark and broader name-clearance review. No trademark ownership is claimed.
