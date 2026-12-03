# Security

## Baseline

- Repository is private-data-safe: no real secrets or customer data belong in source control.
- `.env.example` contains placeholders only.
- Server environment parsing is isolated behind the `server-only` package.
- Baseline response headers disable MIME sniffing, framing, and unnecessary browser permissions.
- GitHub Actions uses read-only repository permissions for CI.

## Before production data

- Choose an authentication provider and threat model.
- Define tenant isolation and authorization tests.
- Add CSRF/origin protections appropriate to the chosen request model.
- Add rate limits and abuse controls.
- Define audit events and retention/deletion procedures.
- Verify webhook signatures and idempotency.
- Review dependency and container/build supply-chain risks.
- Publish privacy disclosures and incident-response procedures.

## Reporting

Do not include secrets, access tokens, customer records, or personal data in public issues. Report suspected vulnerabilities privately to the repository owner.
