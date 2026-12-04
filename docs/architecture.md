# Architecture

This document describes the current merged application foundation. Planned integrations and unimplemented milestones are identified explicitly.

## System context

```mermaid
flowchart LR
  User[Business owner or team member] -->|HTTPS| App[Next.js application]
  App -->|Authentication and tenant-scoped queries| DB[(PostgreSQL)]
  App -->|Build and checks| CI[GitHub Actions]
  CI -->|Ephemeral test database| TestDB[(PostgreSQL)]
  WhatsApp[WhatsApp Business Platform] -.->|Future approved integration| App
  Email[Email transport] -.->|Future security email/digest| App
  Provider[Payment provider] -.->|Not implemented or selected| App
```

No production host, email provider, WhatsApp provider or payment gateway is selected or deployed.

## Technology and runtime

- Next.js App Router with React and TypeScript.
- Server Components by default; client components are used for interactive UI.
- Better Auth handles authentication and organization membership.
- PostgreSQL is the relational system of record; Drizzle ORM provides typed schema/query definitions and committed SQL migrations.
- Zod validates untrusted input.
- Vitest covers unit and PostgreSQL-backed integration behavior.
- GitHub Actions provisions an ephemeral PostgreSQL service for CI.

## Request and authorization flow

Every protected request resolves the session and verifies current organization membership in the server-only data access layer.

```mermaid
sequenceDiagram
  actor User
  participant Browser
  participant Server as Next.js server
  participant Auth as Better Auth
  participant DAL as Server-only DAL
  participant DB as PostgreSQL
  User->>Browser: Request organization data
  Browser->>Server: Page, action or route request
  Server->>Auth: Resolve session
  Auth-->>Server: Authenticated user
  Server->>DAL: Requested organization and validated input
  DAL->>DB: Verify current membership and role
  DB-->>DAL: Membership row or denial
  DAL->>DB: Tenant-scoped query or mutation
  DB-->>DAL: Authorized result
  DAL-->>Server: Result or generic error
  Server-->>Browser: Rendered response
```

## Tenancy model

The current model is a shared PostgreSQL schema:

- Every tenant-owned table has a non-null organization_id foreign key.
- Global plan catalogue rows are reference data, not tenant-owned.
- Tenant relationships and uniqueness constraints include organization_id where required.
- The active-organization session value is a selector, not proof of membership or authorization.
- Every protected operation rechecks membership and role server-side and includes an explicit tenant predicate.
- A client-provided organization ID, role, plan, owner, price or payment state is never authoritative.
- PostgreSQL row-level security is deferred; the DAL and cross-tenant tests remain mandatory.

PostgreSQL foreign-key and unique-constraint checks can bypass row-level security to preserve referential integrity. Distinguishable constraint outcomes can disclose information about hidden rows; map database errors to generic public responses. See [ADR-0002](adr/ADR-0002-tenant-isolation.md).

## Current domain boundaries

### Leads and follow-ups (M4/M5)

Leads and follow-ups are organization-owned records. Follow-ups are first-class records linked to leads, use UTC timestamps and are interpreted in the organization timezone. The default timezone is Asia/Kolkata until organization settings exist. Members' Today workflow is assignment-scoped; owners/admins have the approved broader view.

### PWA (M6)

The service worker caches only an explicit static asset allowlist, manifest, neutral icons and generic offline fallback. It does not cache authenticated HTML, API responses, session material or customer data. Offline behavior is informational and read-only. Implementation is merged; Android/iPhone acceptance is pending.

### Quotations and payments (M7)

Quotations and invoices are tenant-owned snapshots. INR values use integer paise in PostgreSQL BIGINT columns. The server calculates totals and outstanding balances. Payments are manually recorded append-only rows; invoice row locking protects balance updates and overpayment is rejected. There is no payment gateway or custody of funds.

M7 financial hardening is implemented on the current draft branch but not yet merged: organization-timezone financial-year numbering, mandatory payment idempotency, owner/admin reversals with reasons, append-only audit events and PostgreSQL concurrency tests.

### Dashboard, export and email (M8)

M8 product decisions are finalized in [docs/decisions.md](decisions.md), but application implementation has not started. Dashboard visibility, CSV export restrictions and email/digest boundaries must follow that decision record exactly. No email provider, sender domain or scheduler is selected.

## CI pipeline

```mermaid
flowchart TD
  Trigger[Pull request or main push] --> Checkout[Checkout source]
  Checkout --> Runtime[Node 24 and pnpm 12.26.0]
  Runtime --> Install[Frozen dependency install]
  Install --> Migrate[Apply PostgreSQL migrations]
  Migrate --> Snapshot[Verify Drizzle snapshot]
  Snapshot --> Seed[Seed plan catalogue]
  Seed --> Lint[ESLint]
  Lint --> Types[Next.js type generation and TypeScript]
  Types --> Tests[Vitest]
  Tests --> Format[Prettier check]
  Format --> Build[Production build]
```

CI passing is required on the exact PR head and does not itself authorize a merge.

## Operational status

The application is pre-release and not deployed. Production hosting, privacy terms, monitoring/alerting, backup/restore objectives, incident response and legal/name clearance remain unresolved. See [README](../README.md#unresolved-and-not-completed).
