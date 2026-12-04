# ADR-0001: Authentication and organizations

- **Status:** Accepted — Better Auth Organization plugin selected
- **Date:** 2026-12-04
- **Decision owner:** Product Owner
- **Scope:** Architecture only; no authentication code or dependency added

## Context

Leadloop needs individual identities and organization workspaces. One person may belong to multiple organizations. Authorization must be organization-scoped and checked on the server. The current M0 repository has no database or authentication implementation.

**Verified:** Next.js recommends using an authentication library, separating authentication, session management, and authorization, and centralizing authorization in a server-only Data Access Layer (DAL). A route-level/proxy check is not a substitute for checks near the data source. [Next.js authentication guide](https://nextjs.org/docs/app/guides/authentication) (accessed 2026-12-04).

## Options

### A. Better Auth with Organization plugin

**Verified:** Better Auth's Organization plugin supplies organization, member, invitation, active-organization, role and permission concepts. Its documented default organization roles are owner, admin and member. Owner has full control; admin cannot delete the organization or change its owner; member is read-only by default. Custom access-control statements and custom roles are supported. [Organization plugin](https://better-auth.com/docs/plugins/organization) (accessed 2026-12-04).

**Verified:** Better Auth uses cookie-based sessions with a server-side session identifier and database-backed session records by default. Session expiration and refresh are configurable; cookie caching can reduce database lookups but introduces a revocation delay until the cache expires. [Session management](https://better-auth.com/docs/concepts/session-management) (accessed 2026-12-04).

**Verified:** Better Auth documents a Next.js App Router integration through a Route Handler and server API calls using request headers. [Next.js integration](https://better-auth.com/docs/integrations/next) (accessed 2026-12-04).

**Trade-offs:** Organization and invitation behavior is available rather than hand-built, but it adds schema/migration decisions and requires the app to align its authorization model with plugin permissions. Active organization is context, not proof of access: every DAL operation must independently verify membership and permission against the requested organization.

### B. Auth.js

**Verified:** Auth.js provides authentication integrations for Next.js and other frameworks. Its core role/organization data model is not a drop-in equivalent to Better Auth's Organization plugin; organization membership, invitations, role semantics and permission checks would need to be modelled and maintained by Leadloop. [Auth.js documentation](https://authjs.dev/) (accessed 2026-12-04).

**Trade-offs:** Greater control over the domain schema and fewer assumptions about organization workflows, but more custom security-sensitive code and tests for membership, invitation, role change and session integration.

## Proposed role model

| Role           | Proposed authority                                                                                 | Important boundary                                                                                   |
| -------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| owner          | Full organization control; billing/plan ownership; transfer/delete organization                    | Exactly one active owner unless an explicit ownership-transfer workflow is approved                  |
| admin          | Manage members, settings and CRM records                                                           | Cannot transfer ownership, delete organization, or change billing owner                              |
| member         | Work with leads, follow-ups, quotations and payments according to assigned operational permissions | No member administration or billing                                                                  |
| viewer (later) | Read-only access to explicitly permitted CRM records and reports                                   | Must not create, update, delete, export sensitive data, send messages, or change settings by default |

**Recommendation:** Start with owner/admin/member, but define an application permission matrix independent of UI labels. Do not assume the plugin's default member read-only semantics are the intended sales-member permissions; define and test explicit CRM permissions. Treat viewer as a future custom role with read-only permissions, not as an alias for member.

## Session and Next.js authorization design

**Recommendation:**

1. Resolve the session on the server for each protected request.
2. Resolve the requested organization ID from a validated route/action input, then verify the authenticated user is an active member of that organization.
3. Resolve the member's current role/permissions from trusted server-side data; never trust a client-supplied role, active organization, plan, or owner flag.
4. Keep the DAL in server-only modules. DAL functions accept an explicit organization ID and return only authorized DTOs.
5. Every Server Action and Route Handler repeats authentication, membership, permission and input validation; hiding a button or protecting a page is not authorization.
6. Prefer database-backed sessions for revocation and account security. If cookie caching is enabled, choose a short documented TTL and require fresh session checks for sensitive operations (role changes, password/email changes, billing and organization deletion).
7. Use secure, HTTP-only, same-site cookies and production HTTPS; verify CSRF/origin behavior for state-changing requests against the selected library's current guidance.

## Trade-offs and consequences

- Better Auth appears to reduce custom organization plumbing; Auth.js offers more freedom but shifts more RBAC and membership lifecycle work into Leadloop.
- Neither library removes the need for application-level resource authorization and tenant isolation.
- Session revocation, invitation email verification, account recovery, MFA/passkeys and ownership transfer need explicit product/security decisions before production.
- No auth library is selected until the Product Owner approves this ADR. No package is added in M1.

## Accepted decision and consequences

**Accepted:** Use Better Auth with its Organization plugin for authentication and organization membership. Begin with owner, admin and member roles. Keep the application's permission matrix independent of UI labels and enforce it in the server-only DAL. Better Auth's active-organization value is context only and never authorization proof.

**Deferred:** Fine-grained member permissions, viewer role, MFA/passkeys, session lifetime and revocation policy, invitation verification, account recovery, and ownership-transfer details require explicit design before production. No package or authentication code is authorized by this documentation PR.

**Consequences:** M3 may evaluate and implement Better Auth plus the Organization plugin within the approved M3 scope. Every protected request must independently authenticate the user, verify current organization membership and permission, validate inputs, and authorize the resource at the data boundary. Better Auth plugin defaults must not be treated as the final CRM permission model.

1. Approve Better Auth Organization plugin, or choose Auth.js/custom organization model?
2. Should a standard member create/edit leads, quotations and payments, or should operational permissions be separately configurable?
3. Is a viewer role required at launch or only later?
4. Require verified email before accepting invitations and before enabling account recovery?
5. What are the required MFA, session lifetime, device/session revocation and owner-transfer policies?

## Sources

- [Next.js: Authentication and authorization](https://nextjs.org/docs/app/guides/authentication) — official framework guide; accessed 2026-12-04.
- [Better Auth: Organization plugin](https://better-auth.com/docs/plugins/organization) — primary product documentation; accessed 2026-12-04.
- [Better Auth: Session management](https://better-auth.com/docs/concepts/session-management) — primary product documentation; accessed 2026-12-04.
- [Better Auth: Next.js integration](https://better-auth.com/docs/integrations/next) — primary product documentation; accessed 2026-12-04.
- [Auth.js](https://authjs.dev/) — primary project documentation; accessed 2026-12-04.
