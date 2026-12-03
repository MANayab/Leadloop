# ADR-0002: Tenant isolation and data access

- **Status:** Proposed — Product Owner decision required
- **Date:** 2026-12-04
- **Decision owner:** Product Owner
- **Scope:** Architecture and test plan only; no schema or application code

## Context

Leadloop is a multi-tenant CRM. Leads, contacts, follow-ups, quotations, payment records, notes, files and activity history are customer data. A user may belong to more than one organization. Cross-organization disclosure or mutation is a critical security failure.

## Options

### A. Shared PostgreSQL schema with organization_id and server-only DAL

**Recommendation:** Use one shared schema and place a non-null `organization_id` on every tenant-owned table. Enforce organization-scoped foreign keys and unique constraints where appropriate. All tenant queries and mutations go through a server-only DAL.

**Recommendation — schema invariants:**

- Every tenant-owned row has a non-null organization ID.
- Composite foreign keys include organization ID where a child must belong to the same tenant as its parent (for example, lead_id + organization_id).
- Unique constraints for tenant-scoped values include organization ID.
- Organization ID is derived from the authenticated membership context and validated requested workspace; it is never accepted as authority merely because it appears in a form payload.
- Avoid generic unscoped repository methods. DAL methods require an explicit organization ID and include it in every read/update/delete predicate.
- Background jobs, exports, imports, webhooks and scheduled tasks must carry a trusted tenant context and use the same DAL boundary.

**Trade-offs:** Lowest operational complexity and shared schema migrations; strong isolation depends on consistent server-side query discipline and exhaustive tests. A missed predicate can expose another tenant's data.

### B. Separate schema or database per tenant

**Recommendation:** Do not choose for the initial product without a demonstrated isolation, regulatory, contractual or scale requirement.

**Trade-offs:** Stronger physical/logical separation options, but more connection management, migration orchestration, backups, monitoring and per-tenant provisioning complexity.

## PostgreSQL row-level security (RLS)

**Verified:** PostgreSQL RLS policies can restrict which rows are visible or modifiable by normal queries. When RLS is enabled and no applicable policy allows an operation, access is denied by default. Table owners and roles with BYPASSRLS can bypass policies unless the configuration is designed to prevent that. [PostgreSQL Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) (accessed 2026-12-04).

**Recommendation:** Treat RLS as a later defense-in-depth layer, not a replacement for the DAL. Before enabling it:

- use a non-owner, non-BYPASSRLS application database role;
- set tenant context transaction-locally, never as a pooled connection's persistent session state;
- define policies for SELECT, INSERT, UPDATE and DELETE, including WITH CHECK semantics;
- ensure background workers and migrations use distinct, narrowly scoped roles;
- test connection-pool reuse and missing tenant context;
- document how privileged maintenance access is audited.

Do not enable RLS partially and assume it protects tables without policies.

## Cross-tenant test plan

The following is a required acceptance suite before any CRM data feature is considered production-ready.

1. **Read isolation:** Create organizations A and B with distinct users and records. A cannot list, search, count, export or fetch B's records by ID, slug, pagination cursor or guessed URL.
2. **Mutation isolation:** A cannot update, delete, archive, restore or attach notes/files to B's records by supplying B's IDs.
3. **Create isolation:** A cannot create a record in B by forging `organization_id`, parent IDs, owner IDs or nested relation IDs in request payloads.
4. **Relationship isolation:** A cannot link an A lead to a B contact, quotation, payment or activity record. Composite constraints reject cross-tenant references.
5. **Role isolation:** A member cannot use owner/admin operations in their own tenant; a user with no membership cannot access any tenant endpoint.
6. **Multi-membership:** A user belonging to A and B sees only the currently requested tenant after fresh membership verification; changing a client-side active-organization value cannot grant access.
7. **Server entry points:** Repeat tests through pages, Server Actions, Route Handlers, API endpoints, imports, exports, webhooks and background jobs.
8. **Enumeration resistance:** Unauthorized and nonexistent identifiers return equivalent safe outcomes where practical; errors do not disclose whether another tenant's record exists.
9. **RLS (when introduced):** Run the same suite using the actual restricted application role, including missing context and pooled-connection reuse; prove that owner/BYPASSRLS privileges are not used by normal requests.
10. **Regression:** Add automated tests for every tenant-owned table and query family; test tenant boundaries in CI with at least two seeded organizations.

## Consequences

- All tenant-owned tables and DAL interfaces must be designed around organization scope from the first data migration.
- Query review and cross-tenant tests become mandatory for every new feature.
- RLS adds a second enforcement layer but also operational complexity and must be implemented as a complete, tested policy set.
- No database schema or application code is introduced by this ADR.

## Open questions for Product Owner

1. Approve shared-schema tenancy with organization_id and server-only DAL?
2. Require RLS before first production customer, or permit a staged rollout after DAL tests and security review?
3. Are any customers likely to require dedicated databases or data residency commitments?

## Sources

- [Next.js: Authentication guide — Data Access Layer](https://nextjs.org/docs/app/guides/authentication) — recommends centralizing authorization in a DAL; accessed 2026-12-04.
- [PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) — primary database documentation; accessed 2026-12-04.
