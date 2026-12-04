## Summary

Describe the change and the user or engineering problem it solves.

## Scope

- Milestone / approved scope:
- Explicitly out of scope:

## Verification

- [ ] `pnpm lint`
- [ ] `pnpm typecheck`
- [ ] `pnpm test`
- [ ] `pnpm format:check`
- [ ] `pnpm build`
- [ ] Empty-database migration verified (when schema changes)
- [ ] Tenant-isolation and role tests added/updated (when tenant data changes)
- [ ] Manual mobile/accessibility checks noted where applicable

## Security and data

- [ ] No secrets or customer data included
- [ ] Server-side authorization and tenant predicates reviewed
- [ ] Generic errors and safe logging preserved
- [ ] No unapproved dependencies or scope expansion

## Release impact

- [ ] No deployment, tag or release created
- [ ] Documentation and decisions updated
