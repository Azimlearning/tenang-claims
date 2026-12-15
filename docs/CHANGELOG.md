# Tenang — Changelog

> Mandatory session log. Add an entry after every session where code changed, a decision was made or a plan changed. Newest first. Corrections go in a new entry, never an edit to an old one.

Entry format:
```
### YYYY-MM-DD — short summary
- **Changed:** files and why
- **Decided:** decisions and reasons
- **Deviations:** anything that differed from the plan, and why
- **Verified:** what was run and the real result (not "should work")
- **Known issues / next steps:** what is left open
```

---
### 2026-12-15 — Security hardening from the review (D-40); repo closed out
- **Changed:** `src/auth/session.ts` (expiring cookie with a sign-out epoch) and `src/auth/session.test.ts` (rewritten for the new format: expiry, epoch, dotted ids, old two-part cookies refused); `next.config.ts` (safe headers, no `X-Powered-By`); new `src/server/ratelimit.ts` and `src/server/claimView.ts` with tests; route handlers, `src/db/store.ts`, `src/core/policy.ts`, `src/core/types.ts`, `src/i18n/en.ts`, `src/ai/review.ts`, officer claim page and AI review panel for the cited S-xx fixes; `docs/SECURITY-REVIEW-2026-12-15.md` added; `.gitignore` and `eslint.config.mjs` ignore the local `brag-output/` video work.
- **Decided:** D-40 (ADR and PRD row added).
- **Deviations:** the session test was not updated with the code at first and failed 3 tests; fixed in this session.
- **Verified:** `npx vitest run`: 37 files, 392 tests passed; `npm run typecheck` exit 0; `npm run lint` exit 0.
- **Known issues / next steps:** the live security probe was not re-run after the fixes; Playwright e2e not run; the pitch video and deck still show the old 383 test count; `brag-output/` (video sources) is not in git.

### 2026-12-15 — Over-sum claims are flagged, not refused (D-39 changed)
- **Changed:** `src/app/api/claims/route.ts` (removed the 400 refusal for an estimate above the sum insured); `src/i18n/en.ts` (removed `policy.err.overSum`); docs D-39, PRD row, TASKS P7 and journal J-25 now say flag.
- **Decided:** on 2026-12-15 the team asked that the claimant can still submit and the officer decides. The D-38 flag (`over_sum_insured`) now carries this case, as the policy card already said.
- **Deviations:** the earlier entry below describes the refusal. It was replaced by this change.
- **Verified:** `npm run typecheck` exit 0; `npm run lint` exit 0; `npx vitest run`: 35 files, 383 tests passed, after the change.
- **Known issues / next steps:** none new.

### 2026-12-15 — Dummy policies to buy, merged onto the D-38 policy system (D-39)
- **Changed:** `src/core/cover.ts` (dummy covers, quote, plan from covers) and its tests; `src/app/api/policies/route.ts` (buy, recomputed total, plate or address required); `src/app/policy/buy/page.tsx` and `src/components/policy/PolicyBuilder.tsx` (cover choice, live total); `src/app/policies/` (list and detail); `src/app/api/claims/route.ts` (estimate above the sum insured refused); `src/core/types.ts` and `src/db/store.ts` (optional `coverIds`, `monthlySen` on policies); `src/i18n/en.ts` (`policy.fake`, `policy.err.overSum`); `src/app/claims/page.tsx` (Buy policy and My policies buttons).
- **Decided:** D-39. One policy system: buying saves a D-38 policy record; no second table.
- **Deviations:** The earlier separate policy table and claim check were dropped, because D-38 already covers the same claims. Monthly payment and covers are kept on the record for the demo only.
- **Verified:** `npm run typecheck` exit 0; `npm run lint` exit 0; `npx vitest run`: 35 files, 383 tests passed. Live dev server on a scratch DB: buy car with all covers returned 201 (RM 200,000.00 insured, RM 300.00 a month); no plate returned 400; tampered cover returned 400; claim estimate RM 250,000 on that policy returned 400 with the sum insured; claim RM 1,450.50 returned 201; policy list and detail pages returned 200.
- **Known issues / next steps:** Prices and plan mapping are ASSUMED (A-13) and not approved by a teammate; the buy and policy screens were not checked in a browser; Playwright e2e not run in the sandbox.

### 2026-12-15 — P6 built: claims checked against the claimant's own policy

- **Changed:**
  - Core: `Policy`, `PLANS`, `Claim.policyId` in `src/core/types.ts`; new pure `src/core/policy.ts` (coverage table, `checkClaimAgainstPolicy`, `policyStatus`) + `policy.test.ts`.
  - Store: `policies` table, `claims.policy_id` column (added to existing databases), `insertPolicy` / `getPolicy` / `listPolicies`, `backfillPolicyLinks()`; `createClaim` takes `policyId` and copies line, plate or address from the policy. `seed.ts`: five fictional policies (`seedPolicies`), also seeded once into a database that has none; `getStore` backfills old claims on start.
  - API: `POST /api/claims` needs `policyId` (404 / 403), derives the line (disagreeing `line` is 400), ignores client plate and address, returns `{ claim, flags }`; errors are 400 with a `field`. `apiError` gained an optional `field`. The review route passes the policy to the AI review.
  - Screens: `/claim/new` is now "Which policy is this about?" (`?policy=ID`, ended policies greyed); read-only plate or address and a live "Your policy" note (`PolicyNote.tsx`) with warning flags and an inline date error; "Tell your story" never touches the plate. New `PolicyCard.tsx`: "Your policy" on the claimant tracker, "Policy check" on the officer and manager claim view ("No policy linked" when none).
  - AI review (`src/ai/review.ts`): checklist items `policy`, `cover`, `limit`; code cap turns "approve" into "escalate" when one fails; the offline mock escalates too.
  - Pinned text for all policy wording in `src/i18n/en.ts`. Fixtures gained `policyId: null`; `e2e/happy-path.spec.ts` now files as Ahmad under `pol-ahmad-car`.
  - Docs: D-38, A-13, PRD §7, TASKS P6, README, SECURITY T22, AI_JOURNAL J-24.
- **Decided:** D-38. Flags only warn and say an officer decides; errors are limited to things that cannot be right (date outside the period, future date, wrong line). A-13: plans, table, limits and seed policies are fictional.
- **Deviations:** Added a current householder policy for Aina at her seeded Setia Alam address (plan listed only an expired one), so her seeded break-in claim links to a policy; the expired one is for an older address. Seed claims on plates with no policy (for example WXC 3003, BKE 5005) stay "No policy linked". The live check created two test claims in the demo database (TN-1016 for Ahmad, one for Aina under her third-party policy).
- **Verified:** `npx tsc --noEmit` exit 0. `npx vitest run`: 34 files, 374 tests passed. Live on `next dev` (port 3000): Ahmad under `pol-ahmad-car` gave 201 with no flags; incident date in 2020 gave 400 (`field: incidentAt`); Aina's collision under her third-party, fire and theft policy gave 201 with a `not_in_plan` flag; Ahmad with Aina's policy id gave 403; `/claim/new` gave 200 and listed the policies; the demo database migrated in place (policies seeded, seed claims linked); the officer claim page showed the Policy check card and the review checklist showed the `cover` item failing. Not run: Playwright e2e, `npm run build`, a visual check in a browser.
- **Known issues / next steps:** Coverage table and wording need a teammate's review (A-13, PENDING REVIEW in `en.ts`). No screens to buy, renew or edit policies. The urgency score is unchanged.

---
### 2026-12-15 — Photos, super urgent, AI review, AI notifications, photo notes, voice story, profiles and situations

- **Changed:**
  - Photos (D-29): `photos` table and store methods, `src/core/photos.ts`, `/api/claims/[id]/photos` (+ `[photoId]`), `PhotoGallery`, `PhotoGrid`, `PhotoUploader`, `photoUpload.ts`; report form uploads after create.
  - Super urgent (D-31): claim columns, `markUrgent`, `/api/claims/[id]/urgent`, `SuperUrgent.tsx`, officer banner, `claimantUrgent` weight in `src/core/urgency.ts`.
  - AI review (D-32): `src/ai/review.ts`, `/api/claims/[id]/review`, `AiReviewPanel.tsx`, `ClaimActions` prefill.
  - Notifications (D-33): `src/ai/notify.ts`, `src/core/notifications.ts`, `src/server/notifyStatus.ts`, `/api/notifications` (+ `/read`), `NotificationBell.tsx`; transition route uses `after()`.
  - Photo notes (D-34): `src/ai/vision.ts`, image input in `src/ai/providers.ts`, notes column on photos.
  - Voice story (D-35): `src/ai/extract.ts`, `src/core/storyTime.ts`, `/api/claims/extract`, `TellYourStory.tsx`.
  - Profiles and situations (D-36): `src/genui/profiles.ts`, `situation.ts`, `freecard.ts`, `FreeCard.tsx`, `PriorityAction.tsx`, `NeedsQuiz.tsx`, `ProfilePicker.tsx`, optional `plainWords` need; "Why this layout?" removed from claimant screens; `rogue.json` gains a FreeCard with a made-up amount.
  - Docs: D-31–D-37, A-12, J-17–J-23, `docs/research/genui-situations.md`.
- **Decided:** D-31 to D-37 (user requests 2026-12-15).
- **Deviations:** the trained fraud-risk model was declined by the user for now. The "child" profile became "Helping a family member".
- **Verified:** `npx tsc --noEmit` exit 0; `npx vitest run` 30 files, 323 tests passed. Live on `next dev` :3000 (before the last lane): photo upload 201 and view by owner/officer; super urgent moved TN-1002 to third in the queue; review route 200; vision note correct on a test image; notification bodies from OpenRouter; story extraction 2.5 s via OpenRouter; report screen live layout 1.92 s.
- **Known issues / next steps:** microphone not tried in a real browser (needs Chrome/Edge). The keyword net is not negation-aware ("nobody was injured" sets injured). `src/db/seed.ts` does not set `plainWords` (reads as false).
### 2026-12-15 — Notifications: an email on every status change (D-29)

- **Changed:** new `src/notify/` (messages, outbox, transport, send, events, 2 test files) and `src/app/api/_lib/notify.ts`; hooks in the claims, transition and reassign routes; email copy in `src/i18n/en.ts`; `nodemailer` dependency; `.env.example`; docs.
- **Decided:** D-29, outbox table and Mailtrap sandbox SMTP.
- **Deviations:** the plan and execution docs were written after the code; the plan itself was approved in the session first. No email status in the UI (optional in the plan, not built).
- **Verified:** after merging main (`6388104`): `npx vitest run` 25 files, 298 tests passed; `npm run typecheck` exit 0; `npm run lint` exit 0. Before that merge, live on `next dev` with a temporary database and a local test SMTP server: report, take on, request info, answer, reassign and approve sent 6 emails to the right people; Submitted to Approved returned 409 and sent none; with the mail server stopped, a new claim was still accepted and its email was marked `failed`.
- **Known issues / next steps:** not yet checked against a real Mailtrap inbox. `npm run build` and the e2e test were not run.
### 2026-12-15 — P5 built: home (property) cover beside car cover (D-30)

- **Changed:**
  - Plan and execution: `docs/plans/2026-12-15-p5-property-cover.md`, `docs/execution/2026-12-15-p5-property-cover.md`.
  - Domain: `src/core/types.ts` (`LINES`, `Line`, `kindsFor`, four home incident types with labels, `Claim.line`, `Claim.address`), `src/core/pins.ts` (home claims: no tow warning, no car deadlines, home documents), new `src/core/types.test.ts`.
  - Store: `src/db/store.ts` (`line` and `address` columns, migrated for old databases; duplicate check by plate for cars and by address for homes; home claims stored as drivable), `src/db/seed.ts` (two fictional home claims, 14 claims in all), `src/db/store.test.ts` and `src/app/api/_lib/stats.test.ts` (counts, home-claim cases).
  - Pinned text: `src/i18n/en.ts` (home rules and documents, marked PENDING REVIEW).
  - GenUI: `src/genui/plan.ts` (report pins per line, field ids `address`, required and applicable fields per line, home photo angles, tow warning null for homes, CompactForm drops the other line's fields), `src/genui/explain.ts`, `src/components/genui/fieldMeta.ts`, `fields.tsx`, `StepCard.tsx`, `CompactForm.tsx` (unchanged), `formBlock.ts`, `reportForm.tsx` (line and address in the form state and request body).
  - API: `src/app/api/claims/route.ts` (body takes `line`; the incident type must belong to the line; a plate for cars, an address for homes), `src/app/api/plan/route.ts` (`?line=`).
  - Pages: `src/app/claim/new/page.tsx` (cover chooser at `/claim/new`, then `?line=vehicle|property`), `src/app/claim/[id]/page.tsx` and `src/app/officer/claim/[id]/page.tsx` (address or plate), `src/app/officer/dashboard/page.tsx` (duplicate note), `src/app/page.tsx` and `src/app/layout.tsx` (landing copy).
  - AI: `src/ai/triage.ts` (line-aware prompt; mock marks fire and break-in high, as the live prompt does), `src/ai/draft.ts` (home-specific ask, no other-vehicle plate).
  - Test helpers: `src/genui/testkit.ts`, `src/ai/triage.test.ts`, `src/core/pins.test.ts`, `scripts/record-replay.ts` (new fields).
- **Decided:** D-30 (see DECISIONS.md). The cover is chosen first. Home types: break-in or theft at home, house fire, flood or water damage, storm or fallen tree. The address replaces the plate.
- **Deviations:** The plan said "property rules are placeholders marked pending review". They are in place and marked. No car deadline is shown for home claims, because no home deadline has been approved. The e2e happy path still posts to the API with the default car line, so it did not need a change.
- **Verified:**
  - `npm run typecheck` exit 0.
  - `npm run lint` exit 0, 0 problems.
  - `npx vitest run`: 24 files, 284 tests passed (275 before this change, plus 9 new).
  - Live check on a scratch database (`TENANG_DB_PATH=/tmp/p5db/t.db`, `next dev` on port 3300): `aina` posts a house-fire claim → 201, `line: property`, plate empty, address stored, `drivable: true`. A car incident type on a home claim → 400 "not part of this cover". A home claim without an address → 400. A car claim without a plate → 400. A second home claim with the same address in a different case on the same day → `duplicateOf: TN-1015`. `GET /api/plan?screen=report&line=property` → form fields `what, when, where, address, injured, police, description, estimate, photo`, no tow block. `/claim/new?line=property` → 200 "Report a home incident". `/claim/new` → 200 with the two cover choices. Officer `meiling` views `/officer/claim/TN-1015` → 200 with "Property address".
  - Not run: Playwright e2e (browser download blocked in the sandbox), and `npm run build` (fails in the sandbox only on the Google Fonts fetch, as before).
- **Known issues / next steps:**
  - Home rules and documents are PENDING REVIEW. A teammate must approve or rewrite them in `src/i18n/en.ts`.
  - The team must fill in "Why (in our words)" for D-30 and AI_JOURNAL J-16.
  - No home deadline exists yet. If the team wants one, it needs an ADR and an ASSUMED label, like A-01.
  - Existing databases re-seed only after `rm -rf data/`. The new columns are added automatically on start.

### 2026-12-15 — Sign-in fixes: readable input text, usernames without the "u-" prefix

- **Changed:** `src/components/claimant/LoginForm.tsx` (input text set to black, placeholder grey, because the dark theme made inputs white-on-white). Seed user ids renamed `u-ahmad`→`ahmad`, `u-aina`→`aina`, `u-meiling`→`meiling`, `u-daniel`→`daniel` in `src/db/seed.ts`, the tests (`src/auth/*.test.ts`, `src/core/status.test.ts`, `src/db/store.test.ts`), `src/genui/testkit.ts`, `src/app/demo/compare/page.tsx`, `e2e/happy-path.spec.ts`, and `README.md`. Display names are unchanged. Older changelog and plan entries keep the old ids as history.
- **Decided:** usernames are the plain user id (`ahmad`, `meiling`). No separate username field.
- **Deviations:** none from the P4 plan.
- **Verified:** `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run test` 23 files, 275 tests passed (after rebasing onto the manager/theme commit `04d7000` and merge `1c41a55`). Fresh database on `next dev`: `ahmad` / `demo1234` → user returned; `meiling` / `demo1234` → user returned; `u-ahmad` → "Wrong username or password."
- **Known issues / next steps:** a database created before this change still holds the `u-` ids, so sign-in fails for those accounts until the `data/` folder is deleted (it is git-ignored and re-seeds on first start). Teammates need to run `rm -rf data/` once after pulling.

### 2026-12-15 — P4 built: password sign-in and tamper-evident hash chain

- **Changed:**
  - New: `src/auth/password.ts` (+ test), `src/core/chain.ts` (+ test), `src/db/chain.test.ts`, `src/app/api/auth/login/route.ts`, `src/components/claimant/LoginForm.tsx`.
  - Changed: `src/db/store.ts` (migration columns, `auth_events` table, `appendHistory` used by every history write, `verifyChain`, `verifyAuthChain`, `recordAuthEvent`, `ensurePasswords`), `src/app/api/session/route.ts` (POST removed, DELETE kept), `src/app/api/claims/[id]/route.ts` (returns `chain`), `src/app/page.tsx` (sign-in form, demo account list), `e2e/happy-path.spec.ts` (signs in through the login route).
  - Removed: `src/components/claimant/SignInPicker.tsx`.
  - Docs: plan and execution doc (P4), ADR D-23 and D-24, PRD §7, SECURITY.md T17–T20, README, TASKS.md, AI_JOURNAL J-11.
- **Decided:** D-23 password sign-in; D-24 HMAC hash chain. Team agreed on 2026-12-15.
- **Deviations:** sign-out stays `DELETE /api/session` (the plan said `/api/auth/logout`; not needed). The claim API change was added to the plan's scope. The UI does not yet show the chain verdict; only the API returns it.
- **Verified:**
  - `npm run typecheck`: no errors (after `npx next typegen`).
  - `npm run lint`: exit 0.
  - `npm run test`: 23 files, 260 tests passed.
  - `npm run build`: FAILED in this sandbox with "Failed to fetch Geist from Google Fonts" (no internet to fonts.googleapis.com). Not a code error; run it on a machine with internet before hand-in.
  - Live, `next dev` on :3000 with `HISTORY_HMAC_KEY` set and a temp DB: `u-ahmad`/`demo1234` → 200 + HttpOnly cookie; wrong password and unknown user → 401 "Wrong username or password."; `POST /api/session` → 405; TN-1011 chain `ok: true` (5 rows); after a hand edit to row 24 → `ok: false`, `brokenAtId: 24`; `auth_events` shows the 4 attempts.
- **Known issues / next steps:**
  - Build needs internet (fonts) on the machine that runs it.
  - Chain key is in the database unless `HISTORY_HMAC_KEY` is set (D-24 limitation, T19).
  - No login rate limit (T20).
  - The officer/claimant UI does not yet show the chain status; add a small badge next.
  - Teammates' "Why (in our words)" lines in J-11 and D-23/D-24 are still blank.

### 2026-12-15 — P4 planned: password sign-in and tamper-evident hash chain

- **Changed:** `docs/plans/2026-12-15-p4-login-and-hash-chain.md`, `docs/execution/2026-12-15-p4-login-and-hash-chain.md`, `docs/DECISIONS.md` (D-23, D-24), `docs/PRD.md` §7 (D-23, D-24), this entry.
- **Decided:** D-23 password sign-in replaces the picker; D-24 HMAC hash chain on history and login events. Both agreed by the team on 2026-12-15 ("both, commit on main").
- **Deviations:** D-11 is superseded only for sign-in; authorisation guards stay.
- **Verified:** docs only so far; no code run yet. Code, tests and checks are recorded in the next entry.
- **Known issues / next steps:** build steps 2–9 in the execution doc. Key-location limitation (D-24) stays open.


### 2026-12-15 — Manager role, theme toggle, claimant priority, GenUI groundwork

- **Changed:**
  - Manager role: `src/core/status.ts`, `src/core/types.ts`, `src/auth/guard.ts`, `src/db/{store,seed}.ts`, `src/app/manager/page.tsx`, `src/app/api/manager/reassign/route.ts`, `src/components/manager/*`, `src/components/header/Header.tsx`, `src/components/claimant/SignInPicker.tsx`, `src/app/officer/claim/[id]/page.tsx` (read-only for managers, with the reassign form), `src/components/officer/guard.ts`.
  - Theme: `src/app/globals.css` (class-based dark), `src/app/layout.tsx`, `src/components/header/{HeaderControls,ThemeToggleServer,theme}`.
  - Priority: `src/core/urgency.ts` (`urgencyBand`, `claimUrgency`), `src/components/claimant/{UrgencyCard,UrgencyPreview,bandTone}`, inserted in `src/app/claim/[id]/page.tsx` and `src/components/genui/reportForm.tsx`.
  - GenUI groundwork (the lane stopped early on a login error): `src/genui/explain.ts` (plain-English "why this layout", pinned-fact list, read-only audit of what a candidate plan tried), `src/genui/source.ts` (`PlanView` with source label and audit), `src/components/genui/{PinLock,context,DeadlineClock}` (density per stated need, lock badge on pinned values).
- **Decided:** D-25 (one priority band), D-26 (manager role), D-27 (theme toggle). A-11 (band thresholds). Reassigning keeps `updatedAt`, so the waiting clock is not reset.
- **Deviations:** The GenUI "Adapt this screen" panel, "Why this layout?" drawer and compare slide are not built yet.
- **Merged with P4** (password sign-in D-23, hash chain D-24): our decisions renumbered to D-25/D-26/D-27 and J-12/J-13/J-14. The sign-in picker stays removed; the login form now sends a manager to `/manager`. Reassign history rows go through the hash chain (their kind is hashed too), so `verifyChain` holds.
- **Verified:** After the merge: `npx tsc --noEmit`: 0 errors; `npx vitest run`: 23 files, 275 of 275 passed, plus a new check that `verifyChain` holds after a reassign. Before the merge: 20 files, 257 of 257. Two tests were updated to match the changes (reassign keeps `updatedAt`; the injection test mocks `livePlanWithSource`). Pages were not rendered in a browser.
- **Known issues / next steps:** Finish the GenUI panels. A manager cannot reach the clock panel or `/api/stats`. The officer queue still duplicates `claimUrgency` inline.

---

### 2026-12-15 — Team decisions: real build brought in, English only, practice-repo features ported

- **Changed:** Docs updated to the team's 2026-12-15 decisions: `README.md`, `TASKS.md`, `docs/PRD.md`, `docs/DECISIONS.md`, `docs/SOURCES.md`, `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/SECURITY.md`, `docs/EIGHT-QUESTIONS.md`, `docs/plans/*`, `docs/execution/*`, `pitch/slides.md`. Added `CLAUDE.md`, `AI_JOURNAL.md`, `docs/CHANGELOG.md`, `docs/guides/env_setup.md`, `docs/guides/checklist.md`, `.env.example`. Merged `.gitignore` (the `.gitignore.next` file was removed). Added `.claude/` config: `settings.json`, `hooks/check_secrets.mjs`, `agents/doc-keeper.md`, `commands/` (session-end, plan-feature, status), `memory/preflight.md`. `docs/BRIEF.md` was not edited.
- **Decided:**
  - C1: the team builds the real app before the event and brings it. This replaces D-14 "prep kit, no code" and supersedes A-09. The README says the code was written before the event (2026-12-15). That conflicts with the brief's "built today" rule, and the team accepted the risk.
  - C2: English only. Bahasa Malaysia is dropped, with no `ms.ts` and no language toggle (D-21). The i18n parity test is removed. D-18 is now the secret hook only.
  - C3: Afif's practice repo is the feature reference. Ideas are ported, not code: AI triage hint, AI-drafted message the officer edits, keyword safety net (raise-only) with offline fallback, duplicate flag and stats (D-16).
  - C4: `cacheComponents` is off. No `"use cache"` (D-20).
  - C5: shadcn/ui is dropped for plain Tailwind primitives in `src/components/ui/primitives.tsx` (D-22).
  - C6: the event repo is still Azimlearning/tenang-claims.
- **Deviations:** The BM persona, the BM copy task and the i18n parity test are removed from the plans. The brief's "built today" rule is not met for code (accepted, disclosed in README).
- **Verified:** 39 state-machine unit tests passed (`npx vitest run`, 39 of 39, first run). A later run of the whole suite, after other lanes added files: 205 passed in 16 files. Secret hook, run by hand with stdin JSON: planted OpenRouter-shaped key in `src/x.ts` → exit 2; clean content → exit 0; garbage stdin → exit 0; planted key in `.env.local` → exit 0.
- **Known issues / next steps:**
  - No `.github/` CI workflow yet. No Playwright e2e test yet.
  - `next.config.ts` has no explicit `cacheComponents: false`. It is off by Next's default; the setting should be made explicit.
  - A-07 (Nemotron id) must be rechecked on event day. A-09 is superseded; whether the organisers allow pre-written code is not confirmed.
  - Public SVGs from create-next-app (`public/next.svg`, `public/vercel.svg`) are template defaults; check them against the no-branding rule.
