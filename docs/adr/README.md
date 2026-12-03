# Architecture Decision Records

All records in this directory are **Proposed**. No ADR is Accepted. Only the Product Owner may accept a decision.

**Status convention:** Proposed = researched recommendation awaiting explicit Product Owner decision. Accepted = approved by the Product Owner and recorded in a later reviewed change. Rejected/Superseded = decision history retained.

| ADR                                            | Topic                            | Status   | Owner decision needed                                                                        | Open questions                                                            |
| ---------------------------------------------- | -------------------------------- | -------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [ADR-0001](ADR-0001-auth-and-organizations.md) | Authentication and organizations | Proposed | Better Auth Organization plugin vs Auth.js; approve role model and session posture           | Member permissions, viewer timing, MFA, recovery, invitation verification |
| [ADR-0002](ADR-0002-tenant-isolation.md)       | Tenant isolation                 | Proposed | Shared schema + organization_id + server-only DAL; decide RLS timing                         | RLS before production? Dedicated DB needs?                                |
| [ADR-0003](ADR-0003-database-and-hosting.md)   | Database and hosting             | Proposed | Neon vs Render Postgres; Vercel Pro vs Render hosting                                        | Budget ceiling, region, backups, RPO/RTO, support                         |
| [ADR-0004](ADR-0004-plans-and-entitlements.md) | Free and Pro plans               | Proposed | Approve/change placeholder limits and entitlement enforcement                                | Pricing, metric, downgrade grace, exports, GST/refunds                    |
| [ADR-0005](ADR-0005-email.md)                  | Email                            | Proposed | In-app reminders primary; security email + one digest; Resend candidate                      | Provider, digest frequency, sender domain, fallback                       |
| [ADR-0006](ADR-0006-whatsapp.md)               | WhatsApp                         | Proposed | Assisted mode for MVP; Cloud API later                                                       | Paste-to-lead retention, WABA ownership/billing, AI scope                 |
| [ADR-0007](ADR-0007-name-and-legal.md)         | Name and legal                   | Proposed | Keep Leadloop internal pending clearance or screen alternatives; approve DPDP readiness work | Target markets, data fiduciary/processor roles, retention                 |

## Review rules

- ADRs document recommendations, not implementation authorization.
- No status may be changed to Accepted without explicit Product Owner approval.
- Update an ADR through a reviewed PR; preserve the decision history.
- Recheck time-sensitive provider pricing, quotas, product policies and legal commencement notices immediately before implementation.
- Technical and pricing claims must cite official documentation or clearly identify secondary sources, include an access date, and be labelled Verified, Estimate or Recommendation in the ADR.
- M1 is documentation-only. No code, dependencies, database, authentication setup, deployment or vendor account changes are included.
