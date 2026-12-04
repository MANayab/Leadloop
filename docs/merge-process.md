# Pull request and merge process

A green CI result is required but is never merge authorization.

## Branch and PR rules

1. Sync from the latest main and create a feature branch.
2. Work on one branch and one PR at a time.
3. Keep each PR limited to its approved scope. Do not mix documentation, application implementation and unrelated refactors.
4. Never push directly to main, force-push or bypass required checks.
5. Do not add dependencies, secrets, deployment configuration, tags or releases without explicit Product Owner authorization.

## Verification requirements

- Review the complete diff and changed-file list.
- Run relevant local tests and checks.
- Require GitHub Actions quality workflow to pass on the exact current PR head SHA.
- If any commit is added or the PR head changes, verify CI again on that new SHA.
- Confirm the PR is open, non-draft, mergeable and based on the intended current main.
- After an authorized merge, verify the merge commit and main-branch CI run.

## Explicit merge authorization

The only accepted merge authorization is the Product Owner's exact phrase:

**approved, squash-merge**

Approval must clearly apply to the current PR and its current reviewed head. Do not infer approval from “looks good”, a green CI run, prior PR approvals or a standing instruction. If the PR head changes after approval, stop and obtain fresh approval for the changed head.

Squash-merge only. The implementer must not merge before explicit approval. The Product Owner may merge independently.

## Safety and evidence

- Never put secrets, customer PII, credentials or exported row content in commits, logs, screenshots, test fixtures or PR descriptions.
- Use synthetic test data.
- Report PR number, title, branch, exact head SHA, changed files, exact-head CI run/result and manual checks.
- After reporting, stop and wait for the Product Owner. Do not start the next PR or milestone without authorization.
