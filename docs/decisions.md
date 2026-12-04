# Product and architecture decisions

## Confirmed direction

- Product name selected as a working name: Leadloop.
- Free-first SaaS direction with optional premium capabilities later.
- WhatsApp-first lead-to-payment workflow for small businesses and independent service providers.
- Intended workflow: Enquiry → Lead → Follow-up → Quotation → Payment.
- M0 is repository scaffolding only; no product features are approved in this milestone.

## Naming conflict — unresolved

A similarly named product/project, **LeadLoop CRM Automation**, is publicly listed by Sunbot Labs: https://sunbotlabs.com/projects. This is a naming-conflict signal, not a legal conclusion. Leadloop remains a working name only. Trademark, company-name, domain, social-handle, and app-store clearance have not been completed. Do not purchase or register branding assets until the Product Owner approves clearance work.

## Hosting — unresolved

Vercel's current Terms of Service restrict the Hobby plan to personal or non-commercial use: https://vercel.com/legal/terms#hobby-plan. Leadloop is intended as a commercial SaaS, so Vercel Hobby must not be assumed suitable for production. Compare Vercel Pro and alternative hosts, including total recurring cost, regional availability, data location, backups, and operational requirements before selecting hosting. No hosting or deployment is part of M0.

## Email — scope and limits unresolved

No email provider or sending plan has been selected. There is no universal sending quota: limits depend on the provider, plan, account verification, sender-domain reputation, and rate policy. Before selecting a provider, record its current daily/monthly quotas, per-second rate, verification requirements, overage policy, suppression handling, and transactional-email terms. Email sending is explicitly outside M0.

## WhatsApp — scope boundary

The product direction is WhatsApp-first, but M0 includes no WhatsApp SDK, API, provider, webhook, automation, or message sending. Future messaging must use an approved official WhatsApp Business Platform/provider integration, with documented opt-in/consent, template and policy compliance, webhook verification, opt-out handling, and provider pricing. Unofficial WhatsApp Web automation is not an approved approach. Provider selection and exact feature scope remain open.

## Branch-name deviation

The intended original M0 branch name was `feat/m0-foundation`. PR #1 currently uses `feat/m0-production-foundation`. This is a naming deviation only; the branch is retained to honor the instruction to correct the existing PR without creating another branch. No other branch is in scope.

## Toolchain versions and compatibility

All direct dependencies are exact-pinned in `package.json` and resolved in `pnpm-lock.yaml` using pnpm 12.26.0. GitHub Actions validated the package resolution and frozen installation.

- **Next.js 16.5.0 + React/React DOM 19.3.1:** the selected App Router and React runtime versions resolved together in the lockfile and passed the production build.
- **TypeScript 6.0.3:** deliberately pinned below 6.1. Next 16.5's TypeScript integration and `typescript-eslint@8.74.0` both declare a compatible TypeScript range ending before 6.1; TypeScript 7 is therefore not used.
- **ESLint 10.16.0 + `@eslint/js@10.0.1` + `typescript-eslint@8.74.0`:** the flat-config stack has compatible ESLint 10 peer ranges. The project does not add `eslint-config-next`: its bundled React/import/accessibility plugin dependency tree has narrower ESLint peer ranges, so M0 uses the compatible core JavaScript and TypeScript flat configs without introducing peer overrides.
- **Tailwind CSS 4.3.5 + `@tailwindcss/postcss@4.3.5` + PostCSS 8.5.34:** the Tailwind v4 PostCSS integration is used as a matched version pair.
- **Vitest 5.1.2 + Vite 8.4.1:** Vitest 5.1.2 accepts Vite 8; both run on the Node 24 CI runtime.
- **Prettier 3.10.1:** pinned to the prior stable release instead of 3.10.2, which was less than the registry release-age window at initial resolution and caused pnpm to generate an unnecessary workspace exception.
- **Node.js 24 / pnpm 12.26.0:** CI runs Node 24 and verifies the exact pnpm version before frozen installation.

The CI run linked from PR #1 is the evidence for resolver compatibility and executable checks. Exact pins and the committed lockfile keep subsequent installs reproducible.

## M2 — dependency build-script policy and legacy esbuild packages

- **Product Owner decision (confirmed):** dependency lifecycle/build scripts are denied by default. The branch-level pnpm policy is `allowBuilds: { esbuild: false }` (YAML form: `allowBuilds:\n  esbuild: false`). Do not enable esbuild or other dependency build scripts unless a required project tool is demonstrated to fail without that script and the Product Owner explicitly revisits the decision.
- Do not set `strictDepBuilds=false` and do not use `dangerouslyAllowAllBuilds`. Keep the explicit deny policy in place.
- The dependency installation reported ignored build scripts for esbuild **0.18.20**, **0.25.12**, and **0.28.2**. The Product Owner subsequently verified a frozen install with the explicit deny policy; the installed CLI tools and existing quality/build commands also ran successfully in the local Termux environment. CI evidence is tracked on PR #4 and must be rechecked on each new head.
- Lockfile dependency trace: **esbuild 0.18.20** is pulled by `@esbuild-kit/core-utils@3.3.2`, which is a dependency of `@esbuild-kit/esm-loader@2.6.5`, itself used by `drizzle-kit@0.31.11`. **esbuild 0.25.12** is also pulled directly by `drizzle-kit@0.31.11`; **esbuild 0.28.2** is used by `tsx@4.23.15` and is also an optional Vite dependency in the Vite/Vitest toolchain. These are transitive toolchain dependencies, not direct project dependencies, and are not a reason to permit build scripts.
- The lockfile marks **`@esbuild-kit/core-utils@3.3.2`** and **`@esbuild-kit/esm-loader@2.6.5`** deprecated with the notice “Merged into tsx”. They are present in the `drizzle-kit` dependency chain. Do not add, remove, replace, or upgrade dependencies solely as part of recording this decision; any dependency-tree cleanup requires a separate scoped review.
- The policy does not imply that package scripts were executed. Successful CLI use under the deny policy is the observed compatibility evidence; continue to validate CI frozen installs and runtime tooling.

## M2.1 — generated TypeScript artifacts and Dependabot major-update policy

- **Generated build metadata:** `tsconfig.tsbuildinfo` is ignored by Git. This ignore entry was already present in the M2 baseline and is retained.
- **Generated Next.js declarations:** ignore `next-env.d.ts` and do not commit or hand-edit it. Next.js generates this file in the project root and regenerates it during `next dev`, `next build`, or `next typegen`; its content may change with generated route/type metadata. The tracked generated copy is removed from version control. Keep `next-env.d.ts` in the TypeScript `include` list so generated declarations participate in type checking. Put any project-owned custom declarations in separate `.d.ts` files rather than editing the generated file.
- **CI type generation:** because the generated declaration is ignored and no longer checked in, CI runs `next typegen` before `tsc --noEmit`. This ensures generated Next.js declarations exist for the standalone typecheck rather than relying on a previous build artifact.
- **Rationale/source:** the official [Next.js TypeScript configuration documentation](https://nextjs.org/docs/app/api-reference/config/typescript) explicitly recommends adding `next-env.d.ts` to `.gitignore`, says the file is regenerated by Next.js commands, and requires it in `tsconfig.json`'s `include` list. The [Next.js CLI documentation](https://nextjs.org/docs/app/api-reference/cli/next) recommends `next typegen` before a standalone typecheck (accessed 2026-12-04).
- **Dependabot TypeScript policy:** ignore semver-major updates for `typescript` until `typescript-eslint` supports TypeScript 7. Revisit this rule when upstream support is available and the full CI suite is verified.
- **Dependabot Node typings policy:** ignore semver-major updates for `@types/node` while CI uses Node.js 24. Revisit together with an intentional CI runtime upgrade and framework/toolchain compatibility review; type declarations should not silently move ahead of the runtime major.

## ADR acceptance record — 2026-12-04

The Product Owner's standing product decisions were applied through the ADR-status review PR:

- **ADR-0001 — Accepted:** Better Auth with Organization plugin; owner/admin/member baseline. Fine-grained permissions and account-security policy remain deferred.
- **ADR-0002 — Accepted:** Shared schema, organization_id on tenant-owned rows and server-only DAL. RLS and dedicated-tenant infrastructure remain deferred. The PostgreSQL foreign-key/unique-check RLS bypass covert channel is recorded in ADR-0002.
- **ADR-0003 — Accepted, scoped:** Neon for development/staging only. Production hosting/database and public deployment remain deferred.
- **ADR-0004 — Deferred:** Plan table values are placeholders, not approved limits or promises.
- **ADR-0005 — Accepted, scoped:** Security-only transactional email plus one optional digest. Provider and delivery policy details remain deferred.
- **ADR-0006 — Accepted, scoped:** Assisted WhatsApp mode first. Cloud API and automated sending remain deferred.
- **ADR-0007 — Accepted, scoped:** Leadloop is an internal working name only. Legal/name clearance, public branding and DPDP determinations remain deferred.

**Consequences:** These decisions guide milestone implementation but do not authorize work outside the approved sequence. M3 may implement authentication/organization foundations using Better Auth and the shared-schema/server-only DAL approach. No plan limits, production hosting, public branding, outbound email provider, or WhatsApp Cloud API may be assumed approved.

## Open decisions — do not silently assume

- Database provider, hosting region, backups, and migration strategy.
- Authentication provider and account recovery model.
- Tenant model, roles, and authorization boundaries.
- WhatsApp Business provider, onboarding, consent, template management, and pricing.
- Email provider, sending limits, deliverability, and cost.
- Payment provider, reconciliation, refunds, and payment status source of truth.
- Free-plan limits and premium packaging.
- Data retention, export, deletion, and privacy policy.
- Production hosting, observability, incident response, and support model.

## Decision process

Record context, options, trade-offs, selection, and consequences before implementing decisions that affect customer data, recurring cost, security, or vendor lock-in.

## M0.1 — repository safeguards

- **Branch protection status:** Not verified or changed by the agent. The Product Owner must manually configure and verify protection for `main`, required status checks, up-to-date branches, force-push/deletion restrictions, bypass policy, and agent direct-push restrictions. Secret scanning and push protection availability and enablement are also unverified.
- **CI trigger change:** The existing CI workflow now runs on pull requests targeting `main` and on pushes to `main`. The stable required-check job name is `Quality checks`; CI retains `contents: read`, uses concurrency cancellation, and has a 20-minute job timeout.
- **Merge authorization:** No merge without explicit Product Owner approval. A passing CI run or draft/ready status does not constitute merge authorization.

## M0.1 addendum — local developer experience

- **Format command contract:** `package.json` exposes `format` (`prettier --write .`) and `format:check` (`prettier --check .`). CI invokes `pnpm format:check`, so local and CI checks use the same package script. The earlier discrepancy was a mismatch between the clean-clone result reported from the M0 commit and the package script visible in the inspected M0.1 branch; the M0.1 CI definition already called the script, while the developer-facing formatting command was not documented. The exact reported “script not found” could not be reproduced from the currently inspected branch package manifest, which already contained `format:check`.
- **Bundler policy:** Keep Next.js defaults for ordinary development (`pnpm dev`, Turbopack) and keep the production build on Webpack (`pnpm build`, `next build --webpack`). This is intentional: Turbopack provides the default development experience on supported platforms, while the production build remains on the Webpack path already validated by CI and the Android/arm64 report. On a platform where Turbopack is unsupported, use the explicit `pnpm dev:webpack` workaround. This does not make Android/arm64 an officially supported development target.
- **Webpack development performance:** Webpack may be slower in environments relying on WASM bindings. The workaround prioritizes compatibility, not performance parity.

## M4 — lead model and app shell (Product Owner confirmed 2026-12-04)

### Lead fields

- Required: name, trimmed length 1–120 characters. Every other business field is optional.
- Optional fields: phone, email, source, service_interest, estimated_value, notes, assigned_to, lost_reason.
- estimated_value is a non-negative integer in minor currency units (INR paise), bounded by JavaScript's safe integer range.
- assigned_to must identify a member of the same organization.
- Source values: whatsapp, call, walk_in, referral, social, website, other.
- Every lead has UUID id, UUID organization_id, UUID created_by, created_at, updated_at and nullable archived_at.
- Mobile quick-add asks for name and phone only; all remaining fields are available in the Add more expander.

### Status lifecycle

- Status values: new, contacted, quoted, won, lost.
- Enforce the status enum in PostgreSQL with a CHECK constraint and at the input boundary with a Zod enum.
- Any status-to-status transition is allowed. No strict pipeline transitions are imposed.
- Follow-up reminders are M5 scope and are not a lead status.
- Archive leads using archived_at; do not hard-delete. Archived leads are hidden by default.

### Phone and duplicates

- Phone is optional. Preserve the entered text in phone and store a normalized E.164 value in phone_normalized.
- Until organization settings exist, use India (+91) as the default country calling code.
- Do not add a uniqueness constraint on phone. Add an index on (organization_id, phone_normalized).
- Before save, show a possible-duplicate warning for matching normalized phone numbers within the current organization, link to each existing lead, and allow Save anyway.
- Duplicate detection must never search another organization.
- Never log phone numbers, email addresses or notes.

### App shell and UI

- Mobile-first from 360px with minimum 44px touch targets.
- Bottom navigation: Today (M5 placeholder), Leads, More; floating add-lead action.
- Include loading, empty and error states; accessible labels and visible focus.
- Minimal sign-in and sign-up pages only.
- First sign-in without an organization includes a short create-organization onboarding step.
- Leads list supports search by name or phone, filter by status, cursor pagination and newest-first ordering.

### Security and tests

- All lead reads and writes use the server-only DAL. Each operation derives the active organization from the authenticated server session, rechecks membership and includes an explicit organization_id predicate.
- Validate every input with Zod. Return generic public errors and never expose raw database errors.
- Verify assigned_to belongs to the same organization.
- Integration tests prove User A cannot list, read, update or archive Org B leads; non-members receive no lead data; duplicate detection never crosses organizations.
- Never log lead phone, email or notes.

## M5 — follow-ups and Today (Product Owner confirmed 2026-12-04)

### Follow-up record and lifecycle

- Follow-ups are first-class records linked to one lead and one organization; they are never lead statuses.
- Required fields: UUID `id`, `organization_id`, `lead_id`, UTC `due_at` (`timestamptz`), `title` (1–200 characters), `channel` hint (`call`, `whatsapp`, `visit`, `other`), `status` (`open`, `done`, `cancelled`), `assigned_to`, `created_by`, `created_at`, `updated_at`; nullable `completed_at` and `completed_by`.
- Assignment defaults to the lead's assignee when present; otherwise to the creator's organization membership.
- Enforce one open follow-up per lead using a partial unique index on `(organization_id, lead_id) WHERE status = 'open'`.
- Scheduling again on a lead with an open follow-up reschedules that record. Done and cancelled records remain as history.
- When a lead becomes won, lost or archived, cancel its open follow-up automatically.
- Completion captures who and when. The completion UI accepts an optional note and then offers to schedule the next follow-up; the completion note is stored with the completed record.

### Scheduling and timezone

- Presets: Later today (+3 hours, capped at 20:00), Tomorrow 10:00, In 3 days, Next week, and Custom date/time.
- Date/time calculations use the organization timezone. Until organization settings exist, the default is `Asia/Kolkata`; never use the device timezone to determine Today or overdue.
- Store all due timestamps in UTC and convert to/from the configured organization timezone at the boundary.
- After completion, offer the same scheduling presets with a Skip option.
- Offer a one-tap lead status update when appropriate (for example, new → contacted).

### Today and lead detail

- Today sections, in this exact order: Overdue; Due today; Upcoming (next 7 days); New leads with no open follow-up.
- Members see their own assigned items by default. Owners/admins also get an Everyone toggle; member requests for Everyone are denied server-side.
- Follow-up rows provide large tap targets to open the lead, call through a `tel:` link when a phone exists, mark done, and snooze using the preset menu.
- No WhatsApp deep links or WhatsApp message actions in M5; WhatsApp assisted mode belongs to M9.
- Today includes loading, empty ("nothing due, nice") and error states; the UI targets 360px layouts and 44px touch targets with accessible labels.
- Lead detail shows the open follow-up and a short history of done/cancelled follow-ups, newest first.

### Security and acceptance

- All reads and writes go through a server-only DAL with explicit `organization_id` predicates, fresh membership/role checks and Zod validation. Public errors remain generic.
- User A must not read, create, complete or snooze Org B follow-ups.
- Members cannot act on another member's assigned follow-ups; owner/admin may act across assignments.
- Tests cover the partial unique open-follow-up rule, rescheduling, automatic cancellation on won/lost/archive, Asia/Kolkata day boundaries around midnight, and migration from an empty database.
- No push notifications, email reminders (M8 digest only), offline behavior (M6), WhatsApp deep links or new dependencies in M5.

## M6 — PWA privacy and offline boundary

- The PWA may cache only versioned static application assets, the manifest, neutral icons and a generic offline fallback page.
- Never cache authenticated HTML, lead/follow-up data, API responses, session material or user-entered content.
- Offline mode is read-only and informational: no offline mutations, background sync, queued actions, push notifications or messaging.
- Register the service worker only in production over a secure context. A future launch/deployment approval is still required before device acceptance on a public HTTPS origin.
- No new dependencies are approved for M6.

## M7 — quotations, invoices and payment status

- **Approved baseline:** quotations, invoices and multiple partial payments; INR default; exact decimal money; initial product target of 100 active leads; one workspace per user; WhatsApp remains paste-to-lead only.
- Store INR money as integer paise in BIGINT columns. Server-side code calculates all totals and balances; no JavaScript floating-point arithmetic is authoritative.
- A quotation is linked to a lead and contains item snapshots, validity, discount and tax inputs. A sent quotation is immutable; accepted quotations may be converted to one invoice.
- Invoice items are copied snapshots. Invoice payment status is derived from recorded payments: unpaid, partially paid or paid. Outstanding balance is invoice total minus recorded payments.
- Payments are manual, append-only records. Multiple partial payments are supported; overpayment is rejected. No payment gateway, custody of funds, refund flow or accounting integration is included.
- The 100-active-lead figure is an initial product target, not an enforced plan limit. ADR-0004 plan placeholders remain non-enforcing.
- Existing organization membership and server-side authorization remain mandatory. M7 adds no team-collaboration feature or multi-workspace administration.
- WhatsApp paste-to-lead remains the only approved WhatsApp boundary for this milestone; no WhatsApp API, deep links, automation or message sending is included.
- CSV/dashboard work remains M8. PDF generation, tax-compliance claims, payment processing, AI, recurring billing, multi-currency selection and integrations are deferred.

## M7 — final Product Owner hardening decisions (confirmed 2026-12-04)

**Authority:** These decisions supersede any earlier M7 numbering or rollback wording. They record requirements only; implementation remains pending in a separately scoped M7 hardening PR.

- Quotation numbers use `QTN-2026-27-0001`; invoice numbers use `INV-2026-27-0001`.
- The financial year runs 1 April through 31 March. Quotation and invoice sequences reset at the start of each financial year.
- Number allocation is gapless and transactional. A rolled-back transaction consumes no number; rollback must not persist sequence advancement.
- Payment idempotency is required for every payment.
- Full and partial payment reversals are supported; only an owner/admin may reverse, and a reason is mandatory.

## M8 — dashboard, CSV export and security email (scope confirmed 2026-12-04)

- Confirmed milestone scope: tenant-scoped dashboard, CSV export and security-only transactional email plus one optional digest.
- Sequence: M8 → M9 WhatsApp assisted mode → M10 production hardening. Each milestone has one PR with documentation, tests and a completion report.
- Carry forward the shared-schema `organization_id`, server-only DAL, fresh server-side membership/role checks, Zod validation, generic errors, no-PII logging, mobile-first/accessibility and green exact-head CI requirements.
- In-app reminders remain the primary operational reminder channel. Do not email every lead follow-up by default; security messages take priority over digest delivery.
- Provider, sender domain, exact security-event triggers, digest content/cadence, quotas, delivery delay and fallback remain deferred under ADR-0005. Resend is a candidate only, not an approved provider.
- Dashboard metrics, filters, default landing behavior and role visibility are not specified yet.
- CSV export is in scope; CSV import is not. Dataset, column allowlist, PII/financial fields, filters, role access and export limits remain unspecified. The M8 planning document records these questions without treating examples as approved product decisions.
- No new dependencies without the Product Owner's exact `pnpm add -E package@version` command. No deployment, provider credentials, sender-domain setup, tags/releases or repository-settings changes.

## M8 — final Product Owner decisions (confirmed 2026-12-04)

**Authority:** This section records the final M8 product decisions and supersedes the unresolved M8 questions in the earlier planning notes and in `docs/M8-DASHBOARD-CSV-DIGEST.md`. It is a documentation decision only; it does not authorize M8 application implementation. M8 implementation remains subject to its own scoped PR and review.

### Dashboard

- **Periods:** Today, 7 days, 30 days, This month and Custom. Custom ranges are limited to a maximum of 366 days.
- Interpret all periods and date boundaries in the organization's timezone. Use `Asia/Kolkata` as the default organization timezone until an organization-specific timezone is configured.
- **Metrics:** new leads; leads by status and source; overdue, due-today and completed follow-ups; quotations sent and accepted (both count and total value in integer paise); lead-to-won conversion; invoiced total; payments received; outstanding balance; and overdue invoices.
- INR only. All financial aggregation and display must use exact integer-paise arithmetic; do not use JavaScript floating-point values as financial authority.
- Owners and admins may see organization-wide dashboard data. Members may see only data for leads and follow-ups assigned to them; members must not receive or see financial totals.
- Enforce visibility in server-side DAL predicates on every query, not only in the UI. Add appropriate indexes for tenant-scoped filters, date windows, statuses, sources, assignments and financial records. Add tenant-isolation and role-visibility tests, including proof that members cannot access organization-wide or financial aggregates.

### CSV export

- Export is owner/admin only. Members cannot export.
- Supported datasets: leads, follow-ups, invoices and payments. CSV import is not in scope.
- Export only explicitly allowlisted columns. Never include internal notes, secrets, session/authentication material or other non-allowlisted internal fields.
- Maximum 10,000 rows per export. Invoice and payment exports require an explicit date range.
- Rate limit exports to 5 per organization per hour.
- Prevent spreadsheet formula injection by prefixing a single quote to values beginning with any of these characters: `=`, `+`, `-`, `@`, tab or carriage return.
- Generate UTF-8 CSV with a BOM, stream the response, and use a generic filename that does not disclose customer or tenant information.
- Audit each export with actor, dataset, row count and timestamp. Do not log or retain exported content or row values.
- Recheck owner/admin membership and tenant scope server-side for every export. Tests must cover role denial, cross-tenant isolation, allowlisted columns, row limits, required date ranges, rate limits, formula-injection prefixes, streaming/encoding behavior and content-free audit records.

### Security email and optional weekly digest

- No email provider is selected. Do not add a provider, sender domain, credentials or provider-specific dependency.
- Define a provider-agnostic email transport interface and a development/console transport. No new dependencies are approved for this scope.
- Security email types are limited to password reset, email verification, password-changed notification and organization invitation. Keep messages minimal and plain; include no customer or lead data.
- The weekly digest is opt-in and defaults off. Only owners/admins may opt in or receive it. Digest content is counts only; do not include customer records, names, contact details, notes, financial line items or other customer data.
- Implement a digest builder and a secret-protected endpoint for controlled invocation. Do not add a scheduler, scheduled workflow, provider delivery or deployment as part of M8.
- Keep credentials and endpoint secrets out of source control, logs and responses. Apply authorization and rate/abuse controls to the endpoint; do not expose tenant data through endpoint errors or logs.

### Governance and sequencing

- M8 dashboard, CSV export and email work must be scoped and reviewed as an M8 implementation PR. This decision record does not authorize implementation in this documentation PR.
- No new dependencies without the Product Owner's exact batched `pnpm add -E package@version` instruction. No provider/domain selection, deployment, public launch, tags or releases.
- M8 exports and email are explicitly excluded from any standing merge authority. Merge only after the Product Owner gives the exact explicit approval phrase: **"approved, squash-merge"**.
- M9 follows the same one-PR-at-a-time review and merge rule: no merge without the Product Owner's explicit **"approved, squash-merge"**.
