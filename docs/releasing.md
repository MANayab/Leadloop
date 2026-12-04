# Release process

This process is maintainer-controlled. Documentation work must not create tags or GitHub Releases.

## Pre-release checklist

- [ ] Confirm release scope and version with the Product Owner.
- [ ] Verify changelog and release notes match merged functionality.
- [ ] Confirm exact main commit and all required CI checks are green.
- [ ] Confirm migrations apply from an empty database and backup/restore plans exist where relevant.
- [ ] Review tenant isolation, authentication, privacy, accessibility and dependency risks.
- [ ] Confirm no secrets, test credentials or customer data are present.
- [ ] Resolve product-name, trademark, domain and deployment preconditions before public launch.
- [ ] Approve deployment and release publication explicitly.

## v0.1.0-alpha.1

The proposed alpha scope covers M0 through M4 only. M5 follow-ups and later roadmap work are excluded. See [draft release notes](releases/v0.1.0-alpha.1.md).

## Maintainer publication steps

Only the repository owner performs these steps after approval:

1. Update `CHANGELOG.md` with the actual publication date and final changes.
2. Review the release notes and remove unverified statements.
3. Ensure main is clean and CI passes on the exact commit.
4. Create and push annotated tag `v0.1.0-alpha.1` pointing to the approved commit.
5. Create the GitHub Release from that tag and paste the approved notes.
6. Verify the tag target and published release page.

**No tag or release is created by this PR.** Alpha SemVer is a pre-release identifier; it does not imply production suitability.
