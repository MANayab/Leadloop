# M5 — Follow-ups and Today screen

**Status:** Draft planning only. No M5 product decisions are approved yet.

M5 adds a lightweight follow-up workflow to the M4 lead workspace. Follow-ups are first-class records linked to leads; they are never lead statuses. The Today screen surfaces follow-ups that need attention.

## Proposed scope

### Follow-ups
- Create a follow-up from a lead detail view.
- Link every follow-up to exactly one lead and the lead's organization.
- Capture a due date/time and a short action description.
- List, read, update, complete and cancel follow-ups.
- Show overdue, due-today and upcoming follow-ups.
- Keep follow-up history available from the related lead.
- Archive/delete behavior and lifecycle values remain undecided pending product-owner confirmation.

### Today screen
- Replace the M4 placeholder with a useful daily action list.
- Show overdue follow-ups first, then due today, then upcoming.
- Include lead name and a direct link to the lead.
- Provide clear loading, empty, error and completed states.
- Keep the screen mobile-first at 360px with 44px minimum touch targets and accessible labels/focus.

### Security and data boundaries
- Follow-up reads and writes must use a server-only DAL.
- Derive organization and actor identity from the authenticated server session; never trust client-supplied organization IDs or roles.
- Include explicit organization predicates in every query and mutation.
- Verify the linked lead belongs to the active organization.
- Validate all inputs with Zod and return generic public errors.
- Add PostgreSQL constraints and indexes for organization, lead and due-date access patterns.
- Never log lead phone, email, notes or follow-up content.

## Explicitly out of scope
- WhatsApp message sending, WhatsApp Cloud API or unofficial WhatsApp automation.
- Email, push, SMS or external notification delivery.
- Recurring schedules, automated follow-up generation or background jobs.
- Quotations, invoices, payments, billing, plan enforcement and analytics.
- Production deployment or hosting changes.

## Product decisions required before implementation

These questions are intentionally left open in this draft; do not silently choose defaults.

1. **Follow-up content:** Is a short action label sufficient, or should a reminder also have notes?
2. **Due time:** Should users choose an exact time, a date-only due date, or either?
3. **Timezone:** Use the user's device timezone, an organization timezone, or a stored timezone per follow-up? What should happen when a member travels?
4. **Lifecycle:** Which states are required (for example open, completed, cancelled), and can completed/cancelled reminders be reopened?
5. **Completion metadata:** Should the system record who completed a follow-up and when?
6. **Assignment:** Can a follow-up be assigned to a different organization member from the lead's assigned member?
7. **Multiple reminders:** Can a lead have several active follow-ups, including multiple on the same day?
8. **Lead status/archive interaction:** What happens to open follow-ups when a lead is won, lost or archived?
9. **Today range:** Should Today show only local-calendar-day tasks, plus overdue, or also a configurable upcoming window?
10. **Permissions:** Can every member create, edit, complete and cancel follow-ups, or are some actions owner/admin-only?

## Acceptance gates

- Product decisions are recorded in docs/decisions.md before implementation begins.
- Migration applies cleanly to an empty PostgreSQL database and Drizzle snapshot metadata is synchronized.
- Integration tests prove User A cannot list, read, update, complete or cancel Org B follow-ups; non-members receive no data; linked leads cannot cross organizations.
- Tests cover due-date boundaries, timezone behavior, ordering, completion and archived/won/lost lead behavior once those rules are approved.
- Lint, typecheck, tests, formatting and production build pass on the exact PR head.
- Manual review covers 360px, keyboard navigation, visible focus, empty/loading/error states and Today ordering.

## M4 dependency

M4 provides the authenticated app shell, tenant-scoped leads DAL, member assignment, archive behavior and Today placeholder. M5 must build on those boundaries rather than bypassing them.
