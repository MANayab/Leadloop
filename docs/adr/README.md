# Architecture Decision Records

ADR statuses reflect the Product Owner's standing product decisions recorded on 2026-12-04. Accepted decisions are deliberately scoped: unresolved sub-decisions remain Deferred and must not be inferred as approved.

**Status convention:** Accepted = Product Owner-approved direction, within the scope stated in the ADR. Deferred = intentionally not decided; do not implement or imply approval. Rejected/Superseded = decision history retained.

| ADR                                            | Topic                            | Status            | Accepted direction                                                   | Deferred boundaries                                                                                    |
| ---                                              | ---                              | ---               | ---                                                                  | ---                                                                                                        |
| [ADR-0001](ADR-0001-auth-and-organizations.md) | Authentication and organizations | Accepted          | Better Auth with Organization plugin; owner/admin/member baseline    | Fine-grained permissions, viewer role, MFA/passkeys, session durations, recovery and invitation policy |
| [ADR-0002](ADR-0002-tenant-isolation.md)       | Tenant isolation                 | Accepted          | Shared schema, organization_id on tenant-owned rows, server-only DAL | RLS timing/design and dedicated database requirements                                                  |
| [ADR-0003](ADR-0003-database-and-hosting.md)   | Database and hosting             | Accepted (scoped) | Neon for development and staging; PostgreSQL-first portability       | Production provider/hosting, region, backup/RPO/RTO and budget                                         |
| [ADR-0004](ADR-0004-plans-and-entitlements.md) | Free and Pro plans               | Deferred          | Limits remain non-binding placeholders only                          | Numeric limits, pricing, entitlement policy and downgrade behavior                                     |
| [ADR-0005](ADR-0005-email.md)                  | Email                            | Accepted (scoped) | Security-only transactional email plus one optional digest           | Provider, digest cadence, sender domain, quotas and fallback                                           |
| [ADR-0006](ADR-0006-whatsapp.md)               | WhatsApp                         | Accepted (scoped) | Assisted mode first; manual user review/send                         | Cloud API, WABA ownership, message retention and future automation                                     |
| [ADR-0007](ADR-0007-name-and-legal.md)         | Name and legal                   | Accepted (scoped) | Leadloop remains an internal working name                            | Trademark/domain/company/app-store clearance, public branding and legal/DPDP determinations            |

## Review rules

- ADRs document approved direction and explicitly deferred decisions; a scoped acceptance does not approve every open question in the record.
- Only the Product Owner may change an accepted decision.
- Update an ADR through a reviewed PR; preserve decision history.
- Recheck time-sensitive provider pricing, quotas, product policies and legal commencement notices immediately before implementation.
- Technical and pricing claims must cite official documentation or clearly identify secondary sources, include an access date, and be labelled Verified, Estimate or Recommendation.
- ADR acceptance does not authorize implementation beyond the milestone sequence or the Product Owner's standing governance rules.
- No code, dependencies, database, authentication setup, deployment or vendor account changes are included in this ADR-status milestone.
