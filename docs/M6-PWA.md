# M6 — Progressive Web App foundation

**Implementation status: merged. Acceptance status: pending.** M6 implementation is merged. This does not claim Android/iPhone device acceptance, a public HTTPS deployment or production readiness.

## Delivered scope

- Web app manifest and platform-compatible 192px/512px icons.
- Same-origin service worker registered only in production.
- Versioned static build assets, manifest, neutral icons and generic offline fallback page.
- Safe offline message when navigation cannot reach the server.
- Existing authenticated server-rendered application remains online-only.

## Privacy and offline boundary

The service worker must not cache authenticated HTML pages, API/server-action responses, lead/follow-up/organization/account/session data, user-entered content or mutation requests.

M6 is read-only while offline. There are no queued actions, background sync, push notifications or messaging. The cache is restricted to the explicit static allowlist in public/sw.js. Cache-version changes remove only older leadloop-static-* caches.

## Installability and manual acceptance

- Manifest metadata uses **Leadloop (working name)**; it does not establish a cleared public brand.
- Neutral placeholder artwork is not a final brand identity.
- HTTPS is required for real-device acceptance. Localhost is not a substitute for an approved HTTPS staging origin.
- Android: test Chrome's install surface or browser menu.
- iPhone: test Safari Share → Add to Home Screen.

**Still pending:** manual Android and iPhone device acceptance using [the M6 device checklist](M6-PWA-TEST-CHECKLIST.md). No hosting provider or staging origin is selected by this document.

## Verification

Automated tests validate manifest JSON, icon dimensions/signatures, service-worker syntax and the explicit static-only cache policy. Exact PR-head CI must pass migrations, schema snapshot, lint, typecheck, tests, Prettier and production build. Automated checks do not replace device acceptance.
