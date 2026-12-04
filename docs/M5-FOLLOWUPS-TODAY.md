# M5 — Follow-ups and Today screen

**Status:** Implemented and merged in PR #17. Product decisions are final and recorded in [docs/decisions.md](decisions.md).

## Follow-up model

Each follow-up belongs to one organization and one lead.

| Field                          | Rule                                                      |
| ------------------------------ | --------------------------------------------------------- |
| `id`                           | UUID primary key                                          |
| `organization_id`              | Required tenant scope                                     |
| `lead_id`                      | Required lead reference in the same organization          |
| `due_at`                       | Required UTC `timestamptz`                                |
| `title`                        | Required, 1–200 characters                                |
| `channel`                      | `call`, `whatsapp`, `visit`, `other`                      |
| `status`                       | `open`, `done`, `cancelled`                               |
| `assigned_to`                  | Organization member; defaults to lead assignee or creator |
| `created_by`                   | Authenticated user                                        |
| `completed_at`, `completed_by` | Nullable completion metadata                              |
| `created_at`, `updated_at`     | Timestamp metadata                                        |
| `completed_note`               | Optional note captured at completion                      |

Only one open follow-up may exist per lead, enforced by a partial unique index on `(organization_id, lead_id) WHERE status = 'open'`. Scheduling again reschedules the existing open record. Done and cancelled records remain in history. Won, lost or archived leads automatically cancel their open follow-up.

## Scheduling UX

Presets:

- Later today (+3 hours, capped at 20:00)
- Tomorrow 10:00
- In 3 days
- Next week
- Custom date and time

Use organization timezone `Asia/Kolkata` until organization settings exist. Persist UTC timestamps; compute Today and overdue in the organization timezone, never the device timezone.

Completion accepts an optional note, then prompts to schedule the next follow-up using the same presets with Skip. Offer a one-tap lead status change where appropriate (for example, new → contacted).

## Today screen

Sections in order:

1. Overdue
2. Due today
3. Upcoming (next 7 days)
4. New leads with no open follow-up

Members see their own assigned items by default. Owners/admins also get an Everyone toggle. Each follow-up row offers open lead, `tel:` call when a phone exists, mark done and snooze presets. No WhatsApp deep links in M5.

Include loading, empty ("nothing due, nice") and error states. Target 360px screens, 44px touch targets and accessible labels.

## Lead detail

Show the open follow-up and a short history of done/cancelled records, newest first.

## Out of scope

- Push notifications.
- Email reminders (the M8 digest is separate).
- Offline behavior (M6).
- WhatsApp deep links or sending (M9).
- New dependencies.

## Security and tests

All operations use a server-only DAL, explicit organization predicates, fresh membership/role checks, Zod validation and generic public errors.

Required tests:

- User A cannot read, create, complete or snooze Org B follow-ups.
- Members cannot act on another member's assigned items; owner/admin can.
- One-open-per-lead partial unique constraint and reschedule behavior.
- Auto-cancel on won, lost and archived leads.
- Asia/Kolkata due-today/overdue boundaries around midnight.
- Migration applies from an empty PostgreSQL database.
