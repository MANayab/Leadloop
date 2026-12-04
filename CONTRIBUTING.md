# Contributing

## Workflow

- Work on one scoped feature branch and one pull request at a time.
- Never push directly to main, force-push, or merge outside the approved process.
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
- [ ] Migrations apply from an empty database and metadata is synchronized.
- [ ] Documentation and decisions are updated.
- [ ] Lint, typecheck, tests, format check and production build pass.

## CI and merge rules

CI must be green on the exact latest PR head. A PR must be non-draft, mergeable and in scope before squash-merge. If the head changes, re-check CI on the new exact head. After merge, verify the main-branch push workflow. A local pass or an earlier commit's green run is not evidence for the latest head.

## Security

Never publish credentials, customer data, phone numbers, email addresses or private notes in commits, logs, screenshots or issues. Report suspected vulnerabilities through GitHub private vulnerability reporting when enabled; see [SECURITY.md](SECURITY.md).
