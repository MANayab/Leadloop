# ADR-0007: Product name, legal clearance and DPDP readiness

- **Status:** Accepted (scoped) — Leadloop is an internal working name; clearance deferred
- **Date:** 2026-12-04
- **Decision owner:** Product Owner
- **Scope:** Risk register and compliance planning only; no trademark filing or legal conclusion

## Context

The Product Owner selected “Leadloop” as the working product name. Existing project notes identify a similarly named public product/project, **LeadLoop CRM Automation**, listed by Sunbot Labs: https://sunbotlabs.com/projects. This is a naming-conflict signal, not a determination of infringement or ownership.

**Verified from current project records:** The repository README and decisions log describe Leadloop as a working name and explicitly state that trademark, domain, company-name and app-store clearance have not been completed.

**Unverified:** No formal trademark search, legal opinion, company-name clearance, domain availability check, social-handle check or app-store search has been completed for this ADR. Do not describe the name as cleared, available or safe.

## Options

1. **Retain Leadloop pending formal clearance.** Lowest immediate rework, but carries brand-confusion and legal risk.
2. **Pause public branding and evaluate alternatives.** Avoids investing further in a name before clearance; requires naming and domain research.
3. **Rename before public launch.** Highest short-term migration effort, potentially lower future confusion if clearance supports a replacement.

## Three alternative names to evaluate

These are brainstorming candidates only, not availability-checked, searched, recommended as legally safe or cleared:

- **LeadNest**
- **LoopDesk**
- **FollowMint**

Before choosing any candidate, search exact, phonetic and confusingly similar marks in relevant Indian and target-market trademark classes, company names, domains, app stores, social handles and common-law use. Obtain professional trademark/legal advice before public use or purchase.

## Digital Personal Data Protection Act, 2023 and Rules, 2025

**Verified:** The Digital Personal Data Protection Act, 2023 and Digital Personal Data Protection Rules, 2025 have phased commencement. The Government of India notification G.S.R. 843(E), dated 2025-11-13, brings selected institutional/interpretation provisions into force on publication; section 6(9) and section 27(1)(d) after one year; and the principal obligations in sections 3–5, 6(1)–(8) and (10), 7–17, most of 27, 28–34, 36–37 and section 44(2) after eighteen months. That places the one-year tranche at 2026-11-13 and the eighteen-month tranche at 2027-05-13, calculated from the notification date. [MeitY Gazette notification G.S.R. 843(E)](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) (accessed 2026-12-04).

**Verified:** The Digital Personal Data Protection Rules, 2025, notified 2025-11-13, have their own staged commencement: Rules 1, 2 and 17–21 on publication; Rule 4 after one year; and Rules 3, 5–16, 22 and 23 after eighteen months. [MeitY Gazette, G.S.R. 846(E)](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) (accessed 2026-12-04).

**Recommendation:** Build toward compliance before the principal obligations take effect on 2027-05-13. The exact applicability to Leadloop depends on its role, processing purposes, data subjects, exemptions and future notifications; this ADR is not legal advice.

## Product and engineering readiness checklist

**Recommendation — map to the Act and Rules with Indian counsel before production:**

- Identify whether Leadloop acts as Data Fiduciary for account, billing, telemetry and product data, and whether customer businesses are Data Fiduciaries for their own lead/customer records while Leadloop acts as processor under contract.
- Maintain a data inventory, purpose register, lawful-use/consent basis, notice text and evidence of consent/withdrawal where consent is used.
- Provide clear notices, accessible rights request channels and a grievance contact/process.
- Support correction, completion, updating, erasure and withdrawal workflows, subject to applicable retention/legal obligations.
- Define processor contracts, subprocessor inventory, security safeguards and breach notification/incident response.
- Minimize collection; define retention schedules and deletion from primary data, exports, logs and backups.
- Implement access controls, audit trails, encryption, secure secrets handling, incident playbooks and vendor due diligence.
- Assess child-data exposure and whether age-related restrictions/parental consent requirements apply; do not knowingly target children without legal review.
- Determine whether Significant Data Fiduciary obligations could apply; do not assume they do or do not.
- Keep a documented process for government/Board directions and data-principal requests.

The list is a planning checklist, not a complete legal compliance determination. Confirm exact duties and effective dates against the final Gazette and current MeitY/Board guidance before launch.

## Trade-offs and consequences

- Keeping Leadloop as a working name avoids premature brand churn but no external branding, purchases or filings should be made before clearance.
- Renaming later may require repository, product, domain, email and customer-facing migration.
- DPDP readiness affects product architecture, data lifecycle, customer contracts and operational support; it cannot be solved only by a privacy-policy page.
- No legal filing, purchase, registration, public launch or compliance certification is performed in M1.

## Accepted decision and consequences

**Accepted:** Retain “Leadloop” as the internal working name only. Do not buy/register a domain, commission public branding, file a trademark, publish a public site or claim the name is cleared.

**Deferred:** Trademark, company-name, domain, social-handle and app-store clearance; any rename decision; legal determination of controller/processor roles; and a complete DPDP applicability/compliance assessment remain open. The ADR's DPDP checklist is planning guidance, not a compliance certification or legal opinion.

**Consequences:** Repository and internal development may continue using Leadloop as the working name. Public launch, paid branding, customer-facing brand commitments and legal compliance claims remain blocked pending separate review and approval.

1. Should “Leadloop” remain an internal working name while clearance research is commissioned?
2. Should the three alternatives above be screened, or should a fresh naming exercise begin?
3. Which countries are in the initial customer market beyond India?
4. Will customers import personal data about leads/contacts, and will they act as Data Fiduciaries for those records?
5. What retention, export, deletion and customer-support commitments should be designed before the first production customer?

## Sources

- [MeitY: Digital Personal Data Protection Act and related resources](https://www.meity.gov.in/data-protection-framework) — government source; accessed 2026-12-04.
- [Gazette of India: G.S.R. 843(E), DPDP Act commencement notification, 2025-11-13](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) — primary legal instrument; accessed 2026-12-04.
- [Gazette of India: G.S.R. 846(E), DPDP Rules, 2025](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) — primary legal instrument; accessed 2026-12-04.
- [Existing Leadloop naming record](../decisions.md) — repository record; accessed 2026-12-04.
