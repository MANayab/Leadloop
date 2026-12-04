# Contributing

## Before making changes

Read the [documentation index](docs/index.md), [architecture](docs/architecture.md), [security model](docs/security.md), [final decisions](docs/decisions.md) and applicable milestone scope. Product Owner decisions are authoritative; do not revive superseded questions or silently change accepted behavior.

## Workflow

- Work on one scoped feature branch and one pull request at a time.
- Never push directly to main, force-push or merge outside the approved process.
- Use squash-merge only.
- Keep each PR limited to its approved milestone or documentation scope.
- Do not add dependencies, secrets, deployments, tags, releases or repository settings changes without explicit approval.
- Preserve existing user changes and do not commit generated local files without approval.

## Pull request checklist

- [ ] Branch is based on current main and the diff is in scope.
- [ ] No unrelated files, generated artifacts, secrets or customer data.
- [ ] Server-side authorization and tenant predicates cover protected operations.
- [ ] Untrusted inputs are validated with Zod.
- [ ] Generic errors do not expose tenant existence or database details.
- [ ] Tests cover behavior, permissions and cross-tenant access.
- [ ] Migrations apply from an empty database and metadata is synchronized when schema changes.
- [ ] Documentation and decisions are updated.
- [ ] Lint, typecheck, tests, format check and production build pass on the exact head.

## CI and merge rules

CI must be green on the exact latest PR head. A PR must be non-draft, mergeable and in scope before squash-merge. If the head changes, re-check CI on the new exact head. After merge, verify the merge commit and main-branch push workflow.

The only merge authorization is the Product Owner's exact phrase **“approved, squash-merge”** for the current PR and current reviewed head. A passing CI run or earlier approval does not authorize a changed head. See [the merge process](docs/merge-process.md).

## Security

Never publish credentials, customer data, phone numbers, email addresses or private notes in commits, logs, screenshots or issues. Use synthetic test data. Report suspected vulnerabilities privately to the repository owner; see [Security model](docs/security.md).
