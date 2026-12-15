# P4 · Password login and tamper-evident hash chain

**Date:** 2026-12-15 · **Owner:** team (lead decides scope; teammates name themselves in TASKS.md)
**Status:** planned → building

## Why
The team agreed (2026-12-15) to two wow-layer additions on top of the working P1 build:
1. A real sign-in page: username and password, instead of the demo picker that signs anyone in with no password.
2. A cryptographic hash on every transaction and every login, so an edited history row or login record is detectable.

## What changes
| Area | Change |
|---|---|
| Passwords | `scrypt` from `node:crypto` (no new dependency). Only the hash is stored. Seeded users get a password from `DEMO_PASSWORD` (default `demo1234`, shown in README). |
| Sign-in | `POST /api/auth/login` checks username and password, sets the existing HMAC session cookie, and logs the attempt. Wrong username and wrong password return the same message. |
| Sign-out | `DELETE /api/auth/logout`. `/api/session` no longer accepts a POST without a password, so the picker can't bypass login. |
| UI | Landing page becomes a sign-in form. The picker (`SignInPicker.tsx`) is removed. The demo account list shows usernames only. |
| Claim history | `history` gets `prev_hash` and `row_hash`. Each row's hash is HMAC-SHA256 over its fields plus the previous row's hash, per claim. Seed and createClaim also hash. |
| Login log | New `auth_events` table with the same chain (one global chain). Records successful and failed logins. Failed rows never store the password. |
| Verification | `store.verifyChain(claimId)` and `store.verifyAuthChain()`. `GET /api/claims/[id]/history` returns `chainOk` and per-row `hashed` flags. |
| Migration | Existing databases get the new columns with `ALTER TABLE` on start. Rows written before this change have no hash and are reported as `legacy`, not as failures. |

## Out of scope
Sign-up (the "Create account" tab), password reset, MFA, rate limiting, HTTPS, moving the HMAC key outside the database (see ADR D-24 limitations).

## Done means
- `npm run typecheck`, `npm run lint`, `npm run test` pass.
- A test proves: a tampered history row makes `verifyChain` fail; a correct password signs in; a wrong password or unknown user returns 401 with the same message.
- Manual check: sign in as `u-ahmad` with `demo1234`, submit a claim, change status as an officer, then verify the chain shows OK. Edit one history row directly in SQLite and show the check fail.
- Docs updated: ADR D-23 and D-24, PRD §7, changelog, journal, README sign-in section, SECURITY.md threats T4 and new T9/T10.

## Risks
- The HMAC key lives in the database unless `HISTORY_HMAC_KEY` is set. Anyone with the database file and the key can rewrite a chain. This is a demo-level control and is stated as a limitation.
- The seed still creates accounts with the same demo password, so this is not production auth.
