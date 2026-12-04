# Local smoke test — 2026-12-04

- Date: Friday 4 December 2026, IST
- Tester: Ma Nayab
- Build: `pnpm build && pnpm exec next start` (Next.js 16.5.0, webpack production build)
- Commit: `e5c9944` (PR #20 head, M7). Not the merge commit or current main.
- Environment: local run in Termux, Neon dev database (AWS us-east-2), migrations applied with `pnpm db:migrate`. No deployment.
- Device and browser: Redmi Note 14 5G, Android version 16, Chrome 158.0.8127.42
- Not tested: iPhone, other Android devices, other browsers

## Flow tested (run twice)

Sign up, onboarding (workspace creation), create lead, add follow-up, create quotation, record payment.

## Result

Pass. All steps completed, and pages loaded without errors in both runs.

## Not covered

- M6 Android/iPhone device acceptance: still pending.
- M7 Product Owner acceptance: pending.
- No concurrent-payment race test.
- No accessibility or formal mobile UI review.
- Tests used the dev database only. This is not a production-readiness check.

## Known notes

- `pg` prints an SSL-mode deprecation warning for `sslmode=require`. It is harmless now. Optional fix: use `sslmode=verify-full`.

## Scope clarification

- Branch and commit: `feat/m7-quotations-payments` at `e5c9944`, matching origin, clean working tree.
- Not tested: current `main` (includes the PR #20 merge commit and the PR #22 M8 planning docs).
- This record is a local smoke-test report only. It is not M6 device acceptance, M7 Product Owner acceptance, or production-readiness approval.
