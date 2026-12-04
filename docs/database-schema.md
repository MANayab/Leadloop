# Database schema conventions

**Status:** M2 implementation draft. These conventions are subject to Product Owner review and do not represent production deployment approval.

## Database and ORM

- PostgreSQL is the target relational database.
- Drizzle ORM is the typed schema/query layer; SQL migrations are committed and reviewed.
- Runtime database access belongs in server-only modules. Do not import the database client from Client Components or browser bundles.
- Use environment variables for connection configuration. Never commit credentials or real connection strings.
- CI uses an ephemeral PostgreSQL service container. Development may use a local PostgreSQL instance. A future Neon connection must use the provider's documented connection mode and pooling guidance; no Neon project is created in M2.

## Identifiers and timestamps

- Use UUID primary keys for application entities unless a documented interoperability requirement justifies otherwise.
- Use PostgreSQL `timestamptz` for instants such as created/updated timestamps, task due instants and audit events. Store instants in UTC; format for the user's locale at the presentation boundary.
- Use database defaults for creation timestamps where practical, and update timestamps consistently through the data-access layer or database mechanism selected by the implementation.
- Avoid timezone-naive timestamps for events that represent a real point in time.

## Money

- Store INR monetary amounts as integer paise, never floating-point values.
- Keep currency explicit in the model if multi-currency support is introduced; do not infer currency from display formatting.
- Validate non-negative amounts and safe integer bounds at input boundaries. Format rupees/paise only at the presentation boundary.

## Tenant ownership

- Every tenant-owned table introduced in later milestones must have a non-null `organization_id` UUID foreign key.
- M2 introduces no organizations or tenant-owned business records. The `plans` catalogue is global reference data and is not tenant-owned.
- Tenant-owned relationships and uniqueness constraints must include `organization_id` where needed to prevent cross-tenant references or collisions.
- Every tenant query and mutation must be scoped by a server-derived organization context through the server-only data access layer. Never trust a client-supplied organization ID as authorization.
- Row-level security is deferred under the provisional architecture decision; the data access layer and cross-tenant tests remain mandatory.

## Migrations and seeds

- Commit generated SQL migrations and Drizzle migration metadata.
- Review generated SQL before committing. Do not rely on schema push in production workflows.
- Migrations must apply from an empty database in CI.
- Seed scripts must be idempotent and safe to rerun. Use stable natural keys and conflict-safe inserts/updates.
- Do not silently rewrite existing production data in a migration. Destructive changes require a separate reviewed migration and explicit approval.
- Keep schema changes, migration files and corresponding tests in the same pull request.

## Plan catalogue

The global `plans` catalogue currently contains only the `free` and `pro` identifiers. Its columns are `id` (UUID), `key` (unique), `name`, `description`, `limits` (JSONB), `limits_status`, `is_active`, `created_at`, and `updated_at`. The seed inserts the two identifiers with empty `limits` and `limits_status = pending`; conflict handling does nothing so rerunning the seed does not overwrite later catalogue edits. All quota/feature values are placeholders labelled **Product Owner decision pending**. They must not be treated as approved pricing, limits or entitlements. Enforcement is out of scope for M2.

## Running database tasks\n\n- Set a local, non-production `DATABASE_URL` before running database commands.\n- Apply committed migrations with `pnpm db:migrate`; seed the catalogue with `pnpm db:seed`. Both commands require a reachable PostgreSQL database.\n- CI provisions a fresh ephemeral PostgreSQL service, applies migrations, seeds the catalogue, then runs the database integration tests.\n\n## Operational safety

- Keep connection strings and credentials out of source, logs, test snapshots and error responses.
- Health responses expose only a minimal status; never return SQL errors, hostnames, credentials, stack traces or database metadata.
- Use bounded connection timeouts and a small pool appropriate to serverless execution. Confirm exact pool settings against the chosen deployment host before production.
- CI database credentials must be fake, ephemeral service credentials used only inside the workflow.
