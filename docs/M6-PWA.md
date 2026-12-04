# M6 — Progressive Web App foundation

**Status:** Implementation merged. M6 is limited to installability and a privacy-safe offline shell. Real-device acceptance is pending on approved HTTPS staging; see [the Android and iPhone checklist](M6-PWA-TEST-CHECKLIST.md).

## Goals

- Provide a web app manifest and platform-compatible 192px/512px icons.
- Register a same-origin service worker only in production.
- Cache versioned static build assets, the manifest, neutral icons and a generic offline fallback page.
- Show a safe offline message when a navigation cannot reach the server.
- Preserve the existing authenticated server-rendered application when online.

## Privacy and offline boundary

The service worker must not cache:

- Authenticated HTML pages such as /today or /leads.
- API or server-action responses.
- Lead, follow-up, organization, account or session data.
- User-entered content or mutation requests.

M6 is read-only while offline. Do not queue actions, synchronize mutations, register background sync, add push notifications or introduce messaging. Cache only the explicit static allowlist in public/sw.js. A cache-version change removes only older leadloop-static-* caches.

## Installability

- Manifest name and metadata use **Leadloop (working name)**; no public brand or logo claim is made.
- Use neutral placeholder artwork, not a final brand identity.
- HTTPS is required for device acceptance. Localhost is suitable for local development but does not replace a real-device HTTPS check.
- Android: Chrome's install surface or browser menu.
- iPhone: Safari Share → Add to Home Screen. iOS does not use the Android-style automatic install prompt.

## Verification

- Automated tests validate manifest JSON, icon dimensions/signatures, service-worker syntax and the explicit static-only cache policy.
- CI must pass migrations, schema snapshot, lint, typecheck, tests, Prettier and production build on the exact PR head.
- Follow the Android and iPhone manual checklist in M6-PWA-TEST-CHECKLIST.md on an approved HTTPS staging origin. This PR does not deploy or select hosting.
