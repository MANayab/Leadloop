# ADR-0006: WhatsApp-assisted MVP and later Cloud API

- **Status:** Accepted (scoped) — assisted WhatsApp mode first; Cloud API deferred
- **Date:** 2026-12-04
- **Decision owner:** Product Owner
- **Scope:** Product and policy boundary only; no WhatsApp integration

## Context

Leadloop is intended to be WhatsApp-first, but the initial MVP should avoid the cost, onboarding and policy complexity of automated messaging. The CRM should support the user's workflow without impersonating the customer or automating WhatsApp Web.

## MVP: assisted mode

**Recommendation:** Initial MVP uses:

- A click-to-chat link generated from a validated phone number and prefilled message text.
- Copyable message templates for enquiry response, follow-up, quotation and payment reminder.
- A user-controlled action to open WhatsApp, review/edit the message and send it manually.
- A paste-to-lead workflow: user pastes an incoming message or manually records the relevant text and links it to a lead.
- A clear UI distinction between “prepared/opened/copied” and “sent/delivered/read”. Leadloop must not claim a message was sent or delivered when it cannot observe that fact.
- No browser automation, scraping, unofficial WhatsApp Web library, background sending or automatic contact upload.

**Trade-offs:** No per-message Cloud API fee or Meta business onboarding for assisted actions; user remains responsible for reviewing and sending. The CRM cannot reliably know whether the message was actually sent, delivered or read.

## Later phase: WhatsApp Business Platform Cloud API

**Verified:** Meta's policy requires opt-in permission before a business contacts a person on WhatsApp. Outside the 24-hour customer service window, a business may initiate or continue messaging only with approved templates. Within the window, automation is allowed only with clear direct escalation paths. [WhatsApp Business Messaging Policy](https://whatsappbusiness.com/policy/) (accessed 2026-12-04).

**Verified:** The current published WhatsApp Business Platform pricing model is per delivered message, varying by recipient market and message category. A current INR rate card effective 2026-10-01 lists India rates of ₹0.8631 for marketing and ₹0.1150 for utility, authentication and service messages; authentication-international is ₹2.4971. These rates are reproduced in a solution-provider rate-card PDF that links to Meta's pricing documentation, not hosted on Meta itself; treat them as a secondary current rate reference and re-verify against Meta's live rate card and account billing before launch. [Gupshup INR rate card, effective 2026-10-01](https://www.gupshup.ai/resources/wp-content/uploads/2026/11/INR_Oct2026.pdf) (accessed 2026-12-04); [Meta pricing policy](https://developers.facebook.com/docs/whatsapp/pricing) (accessed 2026-12-04).

**Verified:** Meta's WhatsApp Business Solution Terms prohibit AI providers from using the Business Solution primarily to distribute or provide general-purpose AI assistants, subject to the stated regional exception for registered EEA/Brazil numbers. They permit an AI provider as a third-party service provider under restrictions, including not using Business Solution Data to train or improve general AI models. This restriction is about AI being the primary functionality; it should not be overgeneralized into a ban on all business-specific automation. [WhatsApp Business Solution Terms](https://www.whatsapp.com/legal/business-solution-terms/) (accessed 2026-12-04).

**Recommendation:** Do not put an AI chatbot or general-purpose assistant on WhatsApp as the core Leadloop product. If later adding business workflow automation, scope it narrowly to customer-specific CRM operations, provide human handoff and ensure the service remains ancillary to the business messaging use case. Obtain legal/policy review before launch.

## Later API prerequisites

- Meta Business Portfolio and WhatsApp Business Account onboarding, phone-number ownership/verification and payment setup.
- Explicit, recorded, purpose-specific opt-in; separate marketing and transactional preferences where appropriate; opt-out and suppression.
- Approved templates for messages outside the 24-hour window; template category and language governance.
- Webhook signature verification, idempotency, retry strategy, delivery-status handling and audit logs.
- Data minimization, privacy notices, processor/subprocessor review and deletion/retention policy.
- Per-tenant message budgets, spend controls, rate limits and transparent pass-through/markup policy.
- Human escalation path and quality/policy monitoring.

## Trade-offs and consequences

- Assisted mode ships a simpler workflow while avoiding API provider cost and approval dependencies.
- Cloud API could enable verified delivery status and controlled automation, but introduces message fees, policy exposure, operational support and onboarding friction.
- Do not promise Cloud API features or include message fees in a Pro plan until provider and cost decisions are approved.

## Accepted decision and consequences

**Accepted:** The initial WhatsApp experience is assisted mode only: prepare/copy a message or open a click-to-chat link, then let the user review and send manually. The product must distinguish prepared/opened/copied from sent/delivered/read. No browser automation, scraping, unofficial WhatsApp Web library or background sending is allowed.

**Deferred:** WhatsApp Business Platform Cloud API, WABA onboarding/ownership, provider/billing model, paste-to-lead retention, and any AI-assisted WhatsApp functionality are deferred to a later explicit decision.

**Consequences:** M3–M8 must not introduce WhatsApp sending or provider dependencies. The later M9 scope is assisted mode only unless the Product Owner separately approves a Cloud API change. UI wording must never imply delivery confirmation that the product cannot observe.

1. Approve assisted mode as the entire initial WhatsApp scope?
2. Should paste-to-lead store message text, or only a user-entered summary and source link?
3. If Cloud API is considered later, should customers connect their own WABA and pay Meta directly, or should Leadloop act as a solution provider and bill pass-through?
4. Confirm whether any AI-assisted functionality is intended to be available inside WhatsApp or only inside the Leadloop application.

## Sources

- [WhatsApp Business Messaging Policy](https://whatsappbusiness.com/policy/) — Meta/WhatsApp policy; accessed 2026-12-04.
- [WhatsApp Business Solution Terms](https://www.whatsapp.com/legal/business-solution-terms/) — Meta/WhatsApp contractual terms; accessed 2026-12-04.
- [Meta WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing) — official rate documentation; accessed 2026-12-04.
- [Gupshup INR rate card effective 2026-10-01](https://www.gupshup.ai/resources/wp-content/uploads/2026/11/INR_Oct2026.pdf) — secondary rate-card copy; accessed 2026-12-04.
