# Security

## M0 baseline

- No secrets or customer records are stored in this repository.
- `.env.example` contains non-secret configuration placeholders only.
- Server environment access is guarded by the `server-only` package.
- Baseline response headers disable MIME sniffing, framing, and unnecessary browser permissions.
- GitHub Actions has `contents: read` permissions only.

## Before production data

- Define authentication, authorization, and tenant-isolation threat models.
- Add rate limits and abuse controls.
- Define audit events and data retention/deletion procedures.
- Verify messaging and payment webhook signatures and idempotency.
- Review dependency, build, and supply-chain risks.
- Publish privacy disclosures and incident-response procedures.

## Reporting

Do not include secrets, access tokens, customer records, or personal data in public issues. Report suspected vulnerabilities privately to the repository owner.
