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

Use `bash scripts/sync.sh` on a feature branch to fetch and fast-forward that branch, restore a tracked generated `next-env.d.ts` if present, install from the frozen lockfile, format the repository, run all quality checks, commit tracked formatting changes as `style: format`, and push only the current branch. The script refuses to run on `main` or `master`, detached HEAD, or a dirty working tree.


```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000.

## Troubleshooting

Next.js uses Turbopack by default for development. Turbopack may not be supported on some platform and architecture combinations, including Android/arm64 environments running under Termux. Android is not an officially supported development target for this project.

If `pnpm dev` fails with a Turbopack platform or WASM-bindings error, try the Webpack development command:

```bash
pnpm dev:webpack
```

Webpack may run more slowly, particularly when the environment relies on WebAssembly bindings. This is a compatibility workaround, not a claim of full Android support.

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
- [Architecture Decision Records (Proposed)](docs/adr/README.md)
- [Decisions and open questions](docs/decisions.md)
- [Security](docs/SECURITY.md)
- [Repository governance](docs/repo-governance.md)

## Repository governance

Work proceeds through reviewed milestones and pull requests. M0 is foundation only. Do not add database, authentication, tenant, CRM, messaging, email, or payment functionality as part of M0.
