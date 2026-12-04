# SEO, AEO and GEO launch plan

**Status:** Planning only. No marketing pages, indexing, deployment, domain selection or launch activity is authorized here.

## Technical baseline

- Keep the authenticated application private and non-indexable before launch.
- Current baseline: root metadata with title template, description, application name, theme color, viewport, Open Graph and Twitter fields.
- `robots.txt` disallows all crawlers until explicit launch approval.
- Do not publish a sitemap before approved public pages exist.
- Avoid canonical URLs, domain claims or social URLs until the domain is selected and verified.
- Keep structured data truthful and consistent with visible public content.

## Structured data plan

After naming/domain clearance and approval of a public site, evaluate:

- **SoftwareApplication:** only for a real, publicly accessible product page; describe category, operating system and offers only when verified. Do not claim ratings, pricing, availability or capabilities that do not exist.
- **FAQPage:** only when visible user-facing FAQ content genuinely answers product questions and current search-engine eligibility rules support the markup. Do not add hidden FAQ content solely for rich results.
- Validate JSON-LD with current official validators and ensure statements match visible page content.

## Answer-first FAQ content

Plan concise pages that lead with a direct, verifiable answer, followed by scope and evidence. Candidate questions:

- What is Leadloop (working name)?
- Which lead-management workflows are implemented today?
- How does organization-level access control work?
- Is the service deployed or accepting customers?
- Does it send WhatsApp messages automatically?
- Does it process payments?

Every answer must distinguish implemented, planned and unavailable capabilities. No unsupported comparisons, customer counts, testimonials or performance claims.

## Entity consistency

After naming clearance, maintain one verified entity description across repository metadata, public website, documentation, social profiles and structured data. Until then, use **Leadloop (working name)** and make no trademark ownership or official brand claims.

## llms.txt idea

Consider a concise `llms.txt` only after public documentation is approved. It should link to stable public non-sensitive documents, identify the project as pre-release and avoid authenticated routes, customer data, secrets or internal planning. Reassess current ecosystem adoption and crawler guidance before implementation.

## Preconditions before launch

- [ ] Complete trademark search and naming review per [ADR-0007](../adr/ADR-0007-name-and-legal.md); resolve the known naming-conflict signal.
- [ ] Confirm domain availability and ownership only after explicit purchase/registration approval.
- [ ] Obtain explicit deployment and hosting approval; hosting remains undecided.
- [ ] Approve public product description, privacy policy, terms and support contact.
- [ ] Verify security, privacy, accessibility, backup/restore and incident-response readiness.
- [ ] Approve public pages and verify feature claims against merged code.
- [ ] Remove noindex/disallow directives only after explicit launch approval.
- [ ] Create sitemap and canonical URLs only after a verified production domain and approved public pages exist.
- [ ] Validate structured data and social preview assets against final public pages.
