# P4 execution · Password login and hash chain

Work order, one commit per step, each step green before the next.

1. **Docs first:** plan, ADR D-23 and D-24, PRD §7 rows, changelog entry (this commit).
2. **Password hashing:** `src/auth/password.ts` (scrypt hash and verify, constant-time compare) + `password.test.ts`.
3. **Schema migration:** `password_hash` on users; `prev_hash`, `row_hash` on history; new `auth_events` table; `ensureColumn` helper for existing databases.
4. **Hash chain:** `src/core/chain.ts` (pure: canonical string and HMAC, no I/O) + `store` hashing in createClaim, changeStatus, insertHistoryRaw; `verifyChain`; `chain.test.ts` (tamper test).
5. **Login API:** `POST /api/auth/login`, `DELETE /api/auth/logout`; `/api/session` POST removed; auth event logging; route tests where practical.
6. **UI:** `LoginForm.tsx` replaces `SignInPicker.tsx` on the landing page; header sign-out calls `/api/auth/logout`.
7. **E2E helper:** `e2e/happy-path.spec.ts` signs in through `/api/auth/login`.
8. **Verify:** typecheck, lint, test, build; manual sign-in and tamper check; record real output in the changelog.
9. **Docs close-out:** TASKS.md, README sign-in section, SECURITY.md, journal entry, changelog Verified line.
