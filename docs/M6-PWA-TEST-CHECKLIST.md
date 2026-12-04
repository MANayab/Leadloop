# M6 PWA — Android and iPhone manual test checklist

Run this only against an HTTPS staging URL after the Product Owner approves a staging deployment. This PR does not deploy the application or choose a public host. Use a test account with non-sensitive sample data.

## Android — Chrome

- [ ] Open the approved HTTPS staging URL in current Chrome.
- [ ] Confirm the page loads normally and the manifest is fetched without errors.
- [ ] Confirm the app name is shown as **Leadloop (working name)** and the neutral app icon is present.
- [ ] Use Chrome's Install app prompt or menu → **Install app** / **Add to Home screen** (wording varies).
- [ ] Launch from the home-screen icon and confirm it opens in standalone display.
- [ ] Sign in and verify Today and Leads load while online.
- [ ] With the app loaded, enable Airplane mode and navigate/reload.
- [ ] Confirm the generic offline page appears; do not show cached lead, follow-up, organization or account data.
- [ ] While offline, try a read or mutation action. Confirm no mutation is queued or reported as saved.
- [ ] Restore connectivity and reload. Confirm server data loads normally and no stale offline mutation is applied.
- [ ] Publish a newer approved build to staging, reopen the app online and confirm the updated service worker/static assets take effect after reload.
- [ ] Confirm no permission prompt for notifications, contacts, camera or location appears.

## iPhone — Safari

- [ ] Open the approved HTTPS staging URL in Safari (not an embedded in-app browser).
- [ ] Confirm the manifest and neutral icon load; the app name remains **Leadloop (working name)**.
- [ ] Tap Share → **Add to Home Screen**.
- [ ] Confirm the icon and working name appear on the Home Screen, then launch it.
- [ ] Confirm it opens in the standalone home-screen experience.
- [ ] Sign in and verify Today and Leads load while online.
- [ ] Enable Airplane mode and reload/navigate.
- [ ] Confirm only the generic offline fallback is shown; no private CRM data is available offline.
- [ ] Try a mutation while offline. Confirm it is not queued or shown as saved.
- [ ] Restore connectivity and reload. Confirm online data is current and no offline action is replayed.
- [ ] Reopen after an approved staging update and confirm the new version becomes available after reload.
- [ ] Confirm no notification, contact, camera or location permission is requested.

## Responsive and accessibility checks

- [ ] Repeat key screens at 360px width and verify no horizontal overflow.
- [ ] Verify primary actions remain at least 44px high.
- [ ] Navigate the online and offline states using keyboard/switch control where available.
- [ ] Confirm headings, status messages and retry links have accessible names and visible focus.
- [ ] Enable reduced motion and confirm no non-essential motion is introduced by the PWA shell.

## Acceptance record

Record device model, OS version, browser version, staging build/commit, date, pass/fail and any issue link. Do not mark M6 device acceptance complete until both platform checklists have been run on real devices.
