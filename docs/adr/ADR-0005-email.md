# ADR-0005: Email notifications and reminders

- **Status:** Accepted (scoped) — security-only email plus one optional digest; provider deferred
- **Date:** 2026-12-04
- **Decision owner:** Product Owner
- **Scope:** Provider evaluation and notification policy only; no email integration

## Context

Leadloop's core workflow is WhatsApp-first, but reminders must not depend on a third-party email quota. Email is useful for account security, recovery and a digest; it is not the primary operational reminder channel.

## Provider limit example: Resend

**Verified:** Resend's current Free plan lists 3,000 emails/month and a daily cap of 100 emails/day. Its Pro plan lists $20/month for 50,000 emails/month and no daily sending limit; overage is listed at $0.90 per additional 1,000 emails when pay-as-you-go is enabled. [Resend pricing](https://resend.com/pricing) (accessed 2026-12-04).

**Verified:** Resend distinguishes transactional email through its Emails API from marketing email through Broadcasts. [Resend pricing](https://resend.com/pricing) (accessed 2026-12-04).

**Trade-offs:** The free tier is sufficient for early security mail and low-volume digests only if the 100/day cap is monitored. It is not safe to assume that every tenant can send a large batch on a single day. Pricing and quotas can change; recheck before provider selection.

## Options

1. **Resend:** Current candidate with a clear published free quota and paid tier. Requires sender-domain setup, deliverability monitoring, suppression handling and quota management.
2. **Alternative transactional provider:** Keep an adapter boundary and compare provider-specific quotas, regional delivery, data processing terms, bounce handling and support before selection.
3. **No outbound email in initial MVP:** Lowest operational and deliverability burden, but account security and recovery experiences may be weaker.

## Recommendation

- In-app reminders and a dashboard notification centre are the primary reminder channel.
- Email is limited initially to security/account events (verification, password/account recovery, suspicious sign-in or critical security notice) and one optional digest.
- Do not email every lead follow-up by default.
- Digest is opt-in, frequency-controlled (weekly default proposed), with unsubscribe/preferences where legally required and operationally safe.
- Implement per-user and global rate limits, retry with idempotency, bounce/suppression tracking and a delivery audit log.
- Keep provider integration behind a server-only adapter. Never expose API keys in client bundles.
- Do not use a free provider tier as a guarantee of deliverability or SLA.

## Consequences

- Reminder scheduling and delivery state belong to the application, not the email provider.
- Security email must have a fallback/recovery process if a provider quota is reached.
- A digest can be deferred or skipped when daily/monthly quotas approach limits; security messages receive priority.
- Provider and sender domain remain unselected.

## Accepted decision and consequences

**Accepted:** Email scope is limited to account/security events and one optional digest. Email is not the primary operational reminder channel. No per-lead follow-up email or general marketing email is included in the initial product scope.

**Deferred:** Provider selection, sender domain, digest frequency, quotas, delivery SLA and fallback/recovery behavior remain unselected. The digest frequency in the proposal is not yet a final user-facing commitment.

**Consequences:** Any future email integration must be server-only, rate-limited, idempotent, auditable and suppression-aware. Security messages take priority over digest delivery. Provider credentials and sender-domain setup require separate approval and must never be committed.

1. Approve in-app reminders as primary?
2. Approve one weekly opt-in digest and security-only transactional email?
3. Is Resend acceptable as the first provider candidate?
4. What email sender domain and support contact should be used after name clearance?
5. What are acceptable email delivery delay and fallback expectations?

## Sources

- [Resend pricing](https://resend.com/pricing) — provider's current quota and price table; accessed 2026-12-04.
