# Leadloop

Leadloop is a free-first, WhatsApp-first lead-to-payment CRM for small businesses and independent service providers.

**Core workflow:** Enquiry → Lead → Follow-up → Quotation → Payment

The product is being built in reviewed milestones. The current branch establishes the application foundation and a clearly labelled dashboard preview; it does not yet connect to a database, authenticate users, send WhatsApp messages, issue quotations, or process payments.

## Current status

- [x] Next.js App Router application shell
- [x] Responsive dashboard preview with sample data clearly labelled
- [x] Strict TypeScript configuration
- [x] Tailwind CSS v4
- [x] Server-only Zod environment validation
- [x] Lead input schema with unit tests
- [x] ESLint flat configuration and Prettier
- [x] GitHub Actions quality workflow
- [ ] Reproducible dependency lockfile and frozen CI install
- [ ] Database, authentication, and tenant isolation
- [ ] Persistent lead and follow-up workflows
- [ ] WhatsApp integration and payment workflows

## Technology

- Node.js 24+
- pnpm 12.26.0
- Next.js 16 App Router
- React 19
- TypeScript 6
- Tailwind CSS 4
- Zod 4
- Vitest 5

## Local development

```bash
pnpm install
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

## Project decisions

Architecture, security boundaries, and unresolved product decisions are documented in [docs/](docs/).

## Security

- Never commit real credentials or customer data.
- Keep secrets in deployment environment variables.
- Treat the dashboard data as demonstration content, not customer records.
- Do not connect third-party services without a documented security and privacy review.
