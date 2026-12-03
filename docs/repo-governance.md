# Repository governance settings

This document is an implementation checklist for the Product Owner. The agent has not changed repository settings.

## Protect the `main` branch

In GitHub repository Settings → Branches, create a branch protection rule for `main` (or an equivalent repository ruleset) with:

1. Require a pull request before merging.
2. Require status checks to pass before merging.
3. Select the exact required check name: **`Quality checks`**. This is the GitHub Actions job name in `.github/workflows/ci.yml`; the individual commands (install, lint, typecheck, test, format check, and production build) are steps within this single job, not separate required-check contexts.
4. Require branches to be up to date before merging.
5. Block force pushes.
6. Block branch deletion.
7. Do not allow bypass of these protections for the agent account or ordinary contributors. Keep any administrator bypass explicitly limited to the Product Owner's chosen emergency policy.

The `Quality checks` name is intentionally kept stable so it can be selected as a required status check.

## Restrict direct pushes

Configure the branch rule/ruleset so updates to `main` require a pull request. Do not grant the agent account a bypass or direct-push exception. If GitHub exposes a restrict-push / restrict-updates allowlist for this repository and plan, allow only the Product Owner-controlled merge path and exclude the agent account. The intended result is that the agent can propose changes on feature branches but cannot update `main` directly.

## Secret protection

In Settings → Code security and analysis:

- Enable secret scanning if available for this repository's visibility and plan.
- Enable secret scanning push protection if available.
- Review and resolve any existing alerts through the Product Owner's normal security process.

Do not add secrets, tokens, credentials, or private customer data to repository files or workflow logs.

## CI behavior

The workflow runs for pull requests targeting `main` and pushes to `main`. It grants only `contents: read`, cancels superseded runs within the same PR/ref concurrency group, and applies a 20-minute job timeout.

## Verification boundary

The agent can inspect committed workflow and documentation files, but cannot verify from this change whether branch protection/rulesets, required checks, bypass lists, direct-push restrictions, secret scanning, or push protection are enabled in repository settings. The Product Owner must apply and verify those settings manually. Availability of secret scanning and push protection depends on repository visibility, organization policy, and GitHub plan.
