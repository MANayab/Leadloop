# Environment setup

## Requirements

- Node.js 24 or newer (CI uses Node.js 24).
- pnpm 12.26.0.
- PostgreSQL 16 or compatible.
- Git.

Install reproducibly:

    pnpm install --frozen-lockfile

## Required environment variables

Copy .env.example to .env.local and set:

| Variable           | Purpose                      | Requirement                                               |
| ------------------ | ---------------------------- | --------------------------------------------------------- |
| DATABASE_URL       | PostgreSQL connection string | Local/non-production database; credentials remain private |
| BETTER_AUTH_URL    | Better Auth base URL         | Usually http://localhost:3000 locally                     |
| BETTER_AUTH_SECRET | Better Auth secret           | Random value at least 32 characters                       |

The checked-in example contains placeholders only. Replace the sample secret before running the app. Never commit .env.local, real connection strings or secrets. Keep `DATABASE_URL` single-quoted in `.env.local` (for example, `DATABASE_URL='postgresql://USER:PASSWORD@localhost:5432/leadloop_dev'`) so the file can be sourced by Bash/zsh. URL-encode reserved characters in credentials, especially a literal single quote.

## Important: Drizzle CLI does not load .env.local

The Next.js runtime loads .env.local, but drizzle.config.ts reads process.env.DATABASE_URL directly and does not load .env.local. Make DATABASE_URL available in the shell that launches Drizzle Kit.

### Bash or zsh

    set -a
    . ./.env.local
    set +a
    pnpm db:migrate
    pnpm db:seed

This assumes .env.local contains valid shell-compatible assignments. The quoted `DATABASE_URL='…'` assignment shown above is intentional; do not remove its quotes when sourcing the file.

Alternatively:

    export DATABASE_URL='postgresql://USER:PASSWORD@localhost:5432/leadloop_dev'
    pnpm db:migrate

### PowerShell

    $env:DATABASE_URL = "postgresql://USER:PASSWORD@localhost:5432/leadloop_dev"
    pnpm db:migrate
    pnpm db:seed

Use your own local database credentials. Avoid saving credentials in shell history where possible.

## Hosted development PostgreSQL (Neon)

ADR-0003 selects Neon for development/staging only; it does not select a production database or authorize deployment. For a hosted development database, copy the connection string from the Neon Console's **Connect** dialog for the intended project, branch, database and role. Use the direct (non-pooled) connection for Drizzle migrations; a pooled URL may be used for application traffic where appropriate. Keep the provider-supplied `sslmode=require` (and `channel_binding=require`, when present) query parameters: Neon requires TLS. Do not change the URL to `sslmode=disable`.

**node-postgres SSL warning:** if a future `pg` configuration supplies an explicit `ssl` object (for example, a custom CA), do not also leave `sslmode`, `sslcert`, `sslkey` or `sslrootcert` in the connection string. node-postgres documents that those URL parameters replace the `ssl` object and discard its additional settings. The current application uses the connection string; do not add custom TLS options without reviewing this interaction. See [Neon connection-string guidance](https://neon.com/docs/connect/connect-from-any-app) and [node-postgres SSL guidance](https://node-postgres.com/features/ssl).

## Run the application

With variables in .env.local and a reachable database:

    pnpm dev

Open http://localhost:3000.

## Database commands

    pnpm db:migrate
    pnpm db:seed

Migrations are committed under drizzle/. Review generated SQL before committing schema changes. Apply migrations to a fresh database in CI. Do not edit migrations already applied to shared environments; add a forward migration. Seed operations must remain safe to rerun.

## Android / Termux

If the default Next.js development bundler fails to start in Termux, use:

    pnpm dev:webpack

This is a development workaround, not a statement of official platform support.
