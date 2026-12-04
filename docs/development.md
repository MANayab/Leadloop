# Development

## Prerequisites

- Node.js 24 or newer (CI uses Node.js 24)
- pnpm 12.26.0
- PostgreSQL 16 or compatible
- Git and a feature branch

Install dependencies reproducibly:

```bash
pnpm install --frozen-lockfile
```

## Environment

Copy the example file and set local values:

```bash
cp .env.example .env.local
```

Required environment variable names (never commit real values):

- `DATABASE_URL`
- `BETTER_AUTH_URL`
- `BETTER_AUTH_SECRET`

Use a random authentication secret of at least 32 characters. Use a local/test database URL; do not paste credentials into issues or logs.

## Database migrations

Apply committed Drizzle migrations:

```bash
pnpm db:migrate
```

Migrations are version-controlled under `drizzle/`. Do not edit a migration already applied to shared environments; add a forward migration. Verify schema snapshot metadata and test migration application against an empty PostgreSQL database before a data-model PR is ready.

## Safe branch synchronization

Run the repository helper from a clean feature branch:

```bash
./scripts/sync.sh
```

The script fetches and fast-forwards the current branch, installs from the frozen lockfile, runs formatting and quality checks, commits tracked formatting changes as `style: format` and pushes only the current feature branch. It refuses to run on `main`/`master`, detached HEAD or a dirty working tree. Review the script before use and never use it to bypass PR review.

## Tests and quality checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm format:check
pnpm build
```

For formatting, run `pnpm format` and review the resulting diff. CI runs non-mutating checks on pull requests and pushes to main. PostgreSQL integration tests use the CI service database.

## Android / Termux development server

On Android devices running Termux, if the default Next.js development bundler does not start successfully, run the Webpack development server explicitly:

```bash
pnpm exec next dev --webpack
```

The project maintainer verified this command on Next.js 16.5.0 in Termux: the server started and `GET /` returned HTTP 200.

This is a command-line workaround only. It does not require changes to package.json scripts, Next.js configuration or production build configuration. Do not add or change scripts/build settings solely for this workaround. A generated `AGENTS.md` observed during the Termux run was local working-tree output and is not included in the repository change.

## Generated AGENTS.md

Do not commit a generated `AGENTS.md` unless the repository owner explicitly asks to add project instructions. It is not currently ignored by this PR; inspect `git status` and keep it out of commits. Add it to .gitignore only if the project adopts a stable policy to ignore generated copies.
