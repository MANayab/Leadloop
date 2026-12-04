# Architecture

This document describes the current foundation. Future integrations are labelled as planned, not implemented.

## System context

The context diagram shows the user, app and infrastructure boundary.

```mermaid
flowchart LR
  User[Business owner or team member] -->|HTTPS| App[Leadloop Next.js app]
  App -->|Auth and tenant-scoped queries| DB[(PostgreSQL)]
  App -->|Build and checks| CI[GitHub Actions]
  CI -->|Test database| TestDB[(Ephemeral PostgreSQL)]
  WhatsApp[WhatsApp Business Platform] -.->|Future approved integration| App
  Email[Email provider] -.->|Future security and digest email| App
  Payments[Payment provider] -.->|Future integration| App
```

## Request and authorization flow

Every protected request resolves a session and verifies current organization membership in the server-only DAL.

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
  DAL->>DB: Verify membership and role
  DB-->>DAL: Membership row or denial
  DAL->>DB: Tenant-scoped query or mutation
  DB-->>DAL: Authorized result
  DAL-->>Server: Result or generic error
  Server-->>Browser: Rendered response
```

## Entity relationship model

This conceptual ER diagram shows organization, member, user, lead and plan relationships; implementation-only auth tables are omitted.

```mermaid
erDiagram
  ORGANIZATION ||--o{ MEMBER : has
  USER ||--o{ MEMBER : joins
  ORGANIZATION ||--o{ LEAD : owns
  MEMBER o|--o{ LEAD : assigned_to
  ORGANIZATION }o--o| PLAN : selects
  ORGANIZATION {
    uuid id PK
    string name
  }
  USER {
    uuid id PK
    string email
  }
  MEMBER {
    uuid id PK
    uuid organization_id FK
    uuid user_id FK
    string role
  }
  LEAD {
    uuid id PK
    uuid organization_id FK
    uuid assigned_to FK
    string name
    string status
  }
  PLAN {
    uuid id PK
    string key
    string name
    json limits
  }
```

Plan limits are placeholders only; plan enforcement and subscription billing are not implemented.

## Financial record model (M7)

The financial ER diagram shows tenant-owned quotation and invoice snapshots with append-only payment records.

```mermaid
erDiagram
  ORGANIZATION ||--o{ QUOTATION : owns
  LEAD ||--o{ QUOTATION : has
  QUOTATION ||--|{ QUOTATION_ITEM : contains
  ORGANIZATION ||--o{ INVOICE : owns
  LEAD ||--o{ INVOICE : has
  QUOTATION o|--o| INVOICE : converts_to
  INVOICE ||--|{ INVOICE_ITEM : contains
  INVOICE ||--o{ PAYMENT : receives
  QUOTATION {
    uuid id PK
    uuid organization_id FK
    uuid lead_id FK
    string quote_number
    string status
    bigint total_paise
  }
  QUOTATION_ITEM {
    uuid id PK
    uuid organization_id FK
    uuid quotation_id FK
    integer quantity
    bigint unit_price_paise
    bigint line_total_paise
  }
  INVOICE {
    uuid id PK
    uuid organization_id FK
    uuid lead_id FK
    uuid quotation_id FK
    string invoice_number
    string status
    bigint total_paise
  }
  INVOICE_ITEM {
    uuid id PK
    uuid organization_id FK
    uuid invoice_id FK
    integer quantity
    bigint unit_price_paise
    bigint line_total_paise
  }
  PAYMENT {
    uuid id PK
    uuid organization_id FK
    uuid invoice_id FK
    bigint amount_paise
    timestamp paid_at
    string method
  }
```

The workflow diagram shows the manual quotation-to-invoice and partial-payment lifecycle; no payment gateway or outbound messaging is involved.

```mermaid
flowchart TD
  Draft[Draft quotation] --> Sent[Sent manually]
  Sent --> Accepted[Accepted manually]
  Sent --> Rejected[Rejected manually]
  Accepted --> Invoice[Create invoice snapshot]
  Invoice --> Unpaid[Unpaid]
  Unpaid --> Partial[Partially paid]
  Partial --> Paid[Paid]
  Unpaid --> Void[Void before payment]
```

Financial amounts are stored as integer paise. The server calculates totals and derives payment state from append-only payment rows. M7 supports INR only; currency selection is deferred.

## Lead status lifecycle

Lead statuses are new, contacted, quoted, won and lost. Archive is a separate timestamped condition.

```mermaid
stateDiagram-v2
  [*] --> New
  New --> Contacted
  Contacted --> Quoted
  Quoted --> Won
  Quoted --> Lost
  New --> Won
  New --> Lost
  Contacted --> Won
  Contacted --> Lost
  New --> Archived
  Contacted --> Archived
  Quoted --> Archived
  Won --> Archived
  Lost --> Archived
  Won --> [*]
  Lost --> [*]
  Archived --> [*]
```

M5 cancels an open follow-up when a lead becomes won, lost or archived.

## CI pipeline

This diagram mirrors the GitHub Actions quality workflow.

```mermaid
flowchart TD
  Push[Pull request or main push] --> Checkout[Checkout source]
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
  Build --> Result[CI result]
```

## Trust boundaries

- Next.js App Router; server components by default.
- PostgreSQL with Drizzle ORM and committed migrations.
- Better Auth Organization plugin and UUID identifiers.
- Tenant-owned data carries `organization_id`.
- Server-only DAL verifies membership/role and uses explicit tenant predicates.
- Zod validates untrusted input. Client-provided organization, role, plan, identity, financial totals and payment state are never authority.
- M7 stores INR money as integer paise and calculates totals/balances in the server-only DAL.
- PostgreSQL RLS is deferred. See [ADR-0002](adr/ADR-0002-tenant-isolation.md), including the integrity-check limitation.
- Hosting and production deployment remain undecided.
