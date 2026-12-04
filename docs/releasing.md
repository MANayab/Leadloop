# Release process

This process is maintainer-controlled. Documentation or implementation PRs must not create tags, GitHub Releases or deployments.

## Current release status

Leadloop (working name) is pre-release and not deployed. No public release is authorized. Production hosting, privacy terms, monitoring, backups/restore, incident response and legal/name clearance remain unresolved.

## Pre-release checklist

- [ ] Confirm release scope and version with the Product Owner.
- [ ] Verify changelog and release notes match merged functionality.
- [ ] Confirm exact main commit and all required CI checks are green.
- [ ] Confirm migrations apply from an empty database and backup/restore plans exist where relevant.
- [ ] Review tenant isolation, authentication, privacy, accessibility and dependency risks.
- [ ] Confirm no secrets, test credentials or customer data are present.
- [ ] Resolve product-name, trademark, domain and deployment preconditions before public launch.
- [ ] Approve privacy terms, monitoring, backup/restore objectives and incident-response procedures.
- [ ] Approve deployment and release publication explicitly.

## Draft alpha notes

The proposed v0.1.0-alpha.1 entry is a draft only. Reconcile its scope with actual merged milestone status before publication. See [draft release notes](releases/v0.1.0-alpha.1.md).

## Maintainer publication steps

Only the repository owner performs these steps after explicit approval:

1. Update CHANGELOG.md with the actual publication date and final changes.
2. Review release notes and remove unverified statements.
3. Ensure main is clean and CI passes on the exact commit.
4. Create and push an annotated tag only for the approved commit.
5. Create the GitHub Release from that tag and publish approved notes.
6. Verify the tag target and release page.

**No tag, release or deployment is created by this documentation PR.** Alpha SemVer is a pre-release identifier; it does not imply production suitability.
