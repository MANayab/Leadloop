# Leadloop

Leadloop is the working name for a free-first, WhatsApp-first lead-to-payment CRM concept for small businesses and independent service providers. The name has a known naming-conflict risk; it is not trademark, domain, company-name, or app-store cleared.

**Intended workflow:** Enquiry → Lead → Follow-up → Quotation → Payment

## Current milestone: M0

This repository currently contains foundation scaffolding only:

- Next.js App Router and React
- Strict TypeScript
- Tailwind CSS v4
- Server-only Zod environment validation
- ESLint and Prettier
- Vitest foundation test
- GitHub Actions quality checks
- Architecture, security, and decision records

The home page is a static placeholder. There is no product UI, sample customer data, database, authentication, CRM workflow, WhatsApp integration, email sending, payment processing, or deployment configuration.

## Requirements

- Node.js 24+
- pnpm 12.26.0
- Committed pnpm lockfile; use frozen installs for reproducibility

## Local development

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000.

## Quality checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm format:check
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Decisions and open questions](docs/decisions.md)
- [Security](docs/SECURITY.md)

## Repository governance

Work proceeds through reviewed milestones and pull requests. M0 is foundation only. Do not add database, authentication, tenant, CRM, messaging, email, or payment functionality as part of M0.
