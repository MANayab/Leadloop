# Leadloop

Leadloop is the working name for a free-first, WhatsApp-first lead-to-payment CRM concept for small businesses and independent service providers. The name has a known naming-conflict risk; it is not trademark, domain, company-name, or app-store cleared.

**Intended workflow:** Enquiry → Lead → Follow-up → Quotation → Payment

## Current milestone: M3b — authentication and organization security

The repository foundation includes:

- Next.js App Router and React with strict TypeScript
- PostgreSQL, Drizzle ORM and committed migrations
- Better Auth with Organization plugin and UUID identifiers
- `/api/auth` Route Handler
- Server-only session and active-organization membership helpers
- Server-only organization DAL with organization scoping and owner/admin/member checks
- Zod validation and generic authorization errors
- PostgreSQL-backed cross-tenant and role tests
- GitHub Actions quality checks

M3b does not include leads, follow-ups, quotations, payment workflows, M4 UI, WhatsApp integration, email sending or deployment. The product name remains an uncleared working name.

## Requirements

- Node.js 24+
- pnpm 12.26.0
- PostgreSQL for database-backed development and tests
- Committed pnpm lockfile; use frozen installs for reproducibility

## Local development

Use `bash scripts/sync.sh` on a feature branch to fetch and fast-forward that branch, restore a tracked generated `next-env.d.ts` if present, install from the frozen lockfile, format the repository, run all quality checks, commit tracked formatting changes as `style: format`, and push only the current branch. The script refuses to run on `main` or `master`, detached HEAD, or a dirty working tree.

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
# Set a local PostgreSQL DATABASE_URL and a random BETTER_AUTH_SECRET.
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000.

## Quality checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm format:check
pnpm build
```

To apply Prettier formatting locally, run `pnpm format`. CI runs the matching non-mutating `pnpm format:check` script.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Architecture Decision Records](docs/adr/README.md)
- [Database schema conventions](docs/database-schema.md)
- [Security](docs/SECURITY.md)
- [Repository governance](docs/repo-governance.md)

## Repository governance

Work proceeds through reviewed milestones and pull requests. Keep each milestone scoped to its approved PR. Do not deploy, create releases/tags, add secrets, or make out-of-scope CRM changes without explicit approval.
