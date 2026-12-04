# Database schema conventions

**Status:** M3b implementation foundation. Production database/hosting approval remains separate.

## Database and ORM

- PostgreSQL is the target relational database.
- Drizzle ORM is the typed schema/query layer; SQL migrations are committed and reviewed.
- Runtime database access belongs in server-only modules. Do not import the database client from Client Components or browser bundles.
- Use environment variables for connection configuration. Never commit credentials or real connection strings.
- CI uses an ephemeral PostgreSQL service container. Development may use a local PostgreSQL instance. Neon is approved for development/staging only; production hosting remains undecided.

## Identifiers and timestamps

- Use UUID primary keys for application entities unless a documented interoperability requirement justifies otherwise.
- Better Auth core and Organization plugin tables use UUID primary keys and UUID foreign keys, consistent with this document.
- The Better Auth session `active_organization_id` is context text, not an authorization reference or trusted organization identity.
- Use PostgreSQL `timestamptz` for instants such as created/updated timestamps, task due instants and audit events. Store instants in UTC; format for the user's locale at the presentation boundary.
- Avoid timezone-naive timestamps for events that represent a real point in time.

## Money

- Store INR monetary amounts as integer paise, never floating-point values.
- Keep currency explicit in the model if multi-currency support is introduced; do not infer currency from display formatting.
- Validate non-negative amounts and safe integer bounds at input boundaries. Format rupees/paise only at the presentation boundary.

## Tenant ownership

- Every tenant-owned table must have a non-null `organization_id` UUID foreign key.
- The global `plans` catalogue is reference data and is not tenant-owned.
- Tenant-owned relationships and uniqueness constraints must include `organization_id` where needed to prevent cross-tenant references or collisions.
- Every tenant query and mutation must be scoped by a server-derived organization context through the server-only data access layer. Never trust a client-supplied organization ID as authorization.
- Every DAL query against tenant-owned records must include an explicit organization predicate; do not expose unscoped generic repository methods.
- Membership is rechecked for each operation. A session's active organization is untrusted context, not proof of membership.
- Row-level security is deferred under ADR-0002; the data access layer and cross-tenant tests remain mandatory.

## PostgreSQL RLS and constraint side channels

PostgreSQL referential-integrity checks, including foreign-key and unique-constraint checks, bypass row-level security so that database integrity is preserved. Constraint success/failure can reveal information about rows hidden by RLS. Do not expose raw constraint errors; map database failures to generic, non-enumerating public errors. Prefer tenant-scoped unique constraints and composite foreign keys. This limitation is recorded in [ADR-0002](adr/ADR-0002-tenant-isolation.md).

## Migrations and seeds

- Commit generated SQL migrations and Drizzle migration metadata.
- Review generated SQL before committing. Do not rely on schema push in production workflows.
- Migrations must apply from an empty database in CI.
- Seed scripts must be idempotent and safe to rerun. Use stable natural keys and conflict-safe inserts/updates.
- Do not silently rewrite existing production data in a migration. Destructive changes require a separate reviewed migration and explicit approval.
- Keep schema changes, migration files and corresponding tests in the same pull request.

## Plan catalogue

The global `plans` catalogue currently contains only the `free` and `pro` identifiers. Its columns are `id` (UUID), `key` (unique), `name`, `description`, `limits` (JSONB), `limits_status`, `is_active`, `created_at`, and `updated_at`. The seed inserts the two identifiers with empty `limits` and `limits_status = pending`; conflict handling does nothing so rerunning the seed does not overwrite later catalogue edits. All quota/feature values are placeholders labelled **Product Owner decision pending**. They must not be treated as approved pricing, limits or entitlements. Enforcement remains out of scope.

## Running database tasks

- Set a local, non-production `DATABASE_URL` before running database commands.
- Generate schema migrations with `pnpm exec drizzle-kit generate`; apply committed migrations with `pnpm db:migrate`; seed the catalogue with `pnpm db:seed`.
- CI provisions a fresh ephemeral PostgreSQL service, applies migrations, seeds the catalogue, then runs the database integration tests.

## Operational safety

- Keep connection strings and credentials out of source, logs, test snapshots and error responses.
- Health responses expose only a minimal status; never return SQL errors, hostnames, credentials, stack traces or database metadata.
- Use bounded connection timeouts and a small pool appropriate to serverless execution. Confirm exact pool settings against the chosen deployment host before production.
- CI database credentials must be fake, ephemeral service credentials used only inside the workflow.
