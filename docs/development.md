# Development

For prerequisites and exact environment-variable behavior, see [Environment setup](environment.md).

## Prerequisites

- Node.js 24 or newer (CI uses Node.js 24).
- pnpm 12.26.0.
- PostgreSQL 16 or compatible.
- Git and a feature branch.

Install reproducibly:

    pnpm install --frozen-lockfile

## Environment and database

Copy .env.example to .env.local and set DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET (at least 32 characters). Keep DATABASE_URL single-quoted (for example, `DATABASE_URL='postgresql://USER:PASSWORD@localhost:5432/leadloop_dev'`) because the Bash/zsh setup sources `.env.local`; URL-encode reserved characters in credentials, especially a literal single quote. Never commit real values.

**Drizzle Kit does not load .env.local here.** drizzle.config.ts reads process.env.DATABASE_URL directly. Export the variable in the invoking shell before pnpm db:migrate or pnpm db:seed. The quoted assignment above is shell-sourceable; retain its quotes. See [Bash and PowerShell examples](environment.md#important-drizzle-cli-does-not-load-envlocal).

For hosted development/staging PostgreSQL, ADR-0003 selects Neon only for those environments. Use the provider's direct connection string for migrations and retain `sslmode=require` (and `channel_binding=require` when supplied); never disable TLS. If you later add an explicit `pg` `ssl` object, remove conflicting SSL parameters from the URL because node-postgres replaces the object when `sslmode`/certificate parameters are present. Details: [Environment setup](environment.md#hosted-development-postgresql-neon).

## Safe branch synchronization

Run the repository helper from a clean feature branch:

    ./scripts/sync.sh

The script fetches and fast-forwards the current branch, installs from the frozen lockfile, runs formatting and quality checks, commits tracked formatting changes as style: format and pushes only the current feature branch. It refuses main/master, detached HEAD or a dirty working tree. Review the script and resulting diff; it is not a substitute for PR review.

## Tests and quality checks

    pnpm lint
    pnpm typecheck
    pnpm test
    pnpm format:check
    pnpm build

For formatting, run pnpm format and review every changed file. CI runs non-mutating checks on pull requests and pushes to main. PostgreSQL integration tests use the CI service database. See [Testing](testing.md).

## Android / Termux development server

If the default Next.js development bundler does not start successfully in Termux, run:

    pnpm dev:webpack

The project maintainer verified the equivalent command pnpm exec next dev --webpack on Next.js 16.5.0 in Termux: the server started and GET / returned HTTP 200.

This is a command-line workaround only. It does not change package scripts, Next.js configuration or production build configuration, and does not make Android/arm64 an officially supported development target.

## Generated AGENTS.md

Do not commit a generated AGENTS.md unless the repository owner explicitly asks to add project instructions. The root AGENTS.md is ignored because this environment generates it locally; intentionally reviewed repository instructions can be force-added only with explicit approval.
