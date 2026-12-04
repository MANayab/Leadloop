# Testing strategy

## Quality gates

Every pull request must pass the current CI workflow:

1. Frozen pnpm install.
2. PostgreSQL migrations from an empty ephemeral database.
3. Drizzle schema snapshot verification.
4. Plan catalogue seed.
5. ESLint.
6. Next.js type generation and TypeScript typecheck.
7. Vitest.
8. Prettier check.
9. Production build.

CI is authoritative for the exact PR head.

## Test layers

- **Unit:** validation schemas, normalization, business rules and pure utilities.
- **DAL/integration:** PostgreSQL with at least two organizations and separate memberships; verify authorization and tenant predicates.
- **Migration:** apply all migrations to an empty PostgreSQL database and verify schema.
- **Build:** type generation, lint, typecheck, format and production build.
- **Manual acceptance:** mobile layout, keyboard behavior, screen-reader labels, focus order, loading/empty/error states and touch targets. CI cannot prove real-device usability.

Use synthetic data only. Tests must not print customer contact details or notes.

## Tenant-isolation test matrix

| Actor                | Target                                      | Operation                             | Expected result           |
| -------------------- | ------------------------------------------- | ------------------------------------- | ------------------------- |
| User A, Org A member | Org A lead                                  | List/read permitted records           | Allow                     |
| User A, Org A member | Org B lead                                  | List/read by ID or guessed URL        | Deny or generic not-found |
| User A, Org A member | Org B lead                                  | Create/update/archive using Org B IDs | Deny                      |
| Non-member           | Any organization                            | Read or mutate tenant data            | Deny                      |
| Org member           | Own organization                            | Owner-only role assignment            | Deny                      |
| Org admin            | Ordinary member                             | Manage member within role rules       | Allow                     |
| Org admin            | Owner/admin role                            | Promote or change owner               | Deny                      |
| Org owner            | Own organization                            | Assign admin role                     | Allow                     |
| Multi-org user       | Other organization without fresh membership | Change client active-org context      | Deny                      |
| Any tenant actor     | Cross-tenant parent/child IDs               | Create relation                       | Reject with generic error |

Extend the matrix for every tenant-owned table and operation. Test list, search, count, pagination, export, mutation and relationship paths—not only detail-page reads.

## M5 follow-up acceptance tests

M5 must prove User A cannot read, create, complete or snooze Org B follow-ups; members cannot act on another member's assigned items unless owner/admin; only one open follow-up exists per lead; won/lost/archived leads cancel open follow-ups; due-today and overdue boundaries use Asia/Kolkata around midnight; and the migration applies to an empty database.


## M7 quotation and payment acceptance tests

- Use integer paise and prove totals, discount and tax rounding without floating-point drift.
- Reject negative, zero, malformed or oversized amounts; reject discounts above subtotal and quantities outside the accepted range.
- Prove quotation line-item snapshots remain stable after lead edits and sent/accepted quotations cannot be edited.
- Convert an accepted quotation to one invoice only; invoice line items and totals must be an immutable copy.
- Prove multiple partial payments produce exact unpaid, partially-paid and paid balances; reject overpayment, payment on void invoices and duplicate conversion.
- Prove User A cannot read or mutate Org B quotations, quotation items, invoices, invoice items or payments.
- Prove every relation is organization-scoped and migrations apply from an empty PostgreSQL database.
