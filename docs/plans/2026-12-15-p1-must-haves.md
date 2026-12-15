# Plan — P1 Must-haves green without AI (0:40–1:30)

> Phase P1 of `docs/PRD.md §6`. Execution doc: `docs/execution/2026-12-15-p1-must-haves.md`.
> A plan says **what and why**. The execution doc says **how and in what order**. Keep them separate — when they merge, both stop being read.

## Why this exists

The judges score a working demo first (`docs/BRIEF.md §3`). Problem A's must-haves (`§1`) — report, track, answer info; queue, take on, request info, approve/reject with a reason; illegal jumps blocked; every change in history — must work end to end in **preset** mode before any AI is touched. Gate at 1:30.

## What's already covered (no work needed)

- From P0: scaffold, scripts, CI, `core/status.ts` + tests, storage decision (D-02), shell + picker, BM/EN copy started.
- Rules are fixed in the brief: holder table, urgency weights (A-04), deadlines (A-01..A-03), catalog MUST list (`§5`, `§6`).

## Scope

**In:**
- `core/`: clock, deadlines, urgency, holder, money, pins — each with unit tests using the injected clock (D-03, D-09, D-12).
- `db/store.ts` with transactional `changeStatus` (D-05); `db/seed.ts`: 12 claims across all statuses, 2 claimants, 2 officers; seed loads on first run.
- `auth/session.ts` + `auth/guard.ts` (D-11); called in every route handler.
- API route handlers: Zod-validated input; 409 on illegal transitions, 403 on wrong role/owner.
- `i18n/en.ts` + `ms.ts` complete for P1 screens + the key-parity Vitest test (D-18).
- `genui/`: catalog MUST items (StepCard, CompactForm, ClaimTracker, HolderBadge, DeadlineClock, TowWarning, BuddyTip), presets for both personas, renderer, `mergePins`, `numberGuard`, plan validation — with tests (D-06).
- Claimant: report flow, tracker, answer-info form. Officer: urgency-sorted queue, claim page with take on / request info / approve / reject + reason.
- One Playwright happy path.

**Out (and why):**
- **All AI** — live mode, replay, rogue fixture, AI priority/summary hint → P2. P1 must be green without AI; `GENUI_MODE` stays `preset` (D-07).
- STRETCH catalog items (PhotoChecklist, RouteExplainer, CallMeCard) → top of the cut order.
- Dashboard, notifications, demo clock fast-forward → P2 / cut order.
- Nyu moods and motion → P2; P1 uses the placeholder.
- Responsive polish, empty/loading states, input limits → P3.
- Photo upload — optional in `§1`; only if a lane is idle.

## Approach

Build inward-out: pure `core/` with tests first (P2), then store + guard + API (P2), while P1 builds `genui/` against fixed presets and P3 builds screens against the presets and API. P4 writes the Playwright path as soon as the officer page exists. The store is the only writer of status; screens never compute allowed actions themselves — they ask `core/status.ts`. Every library step starts with "read current docs — do not use memory".

## Risks & unknowns

| Risk / unknown | Confidence | Mitigation |
|---|---|---|
| node:sqlite transaction API (BEGIN/COMMIT vs helper) | Unknown until docs read | Read Node 24 docs; test that a refused or failing change writes no history row |
| Next.js route handler signature (`params`, cookies) differs from memory | Unknown until docs read | Read current docs before the first handler; copy the pattern into ARCHITECTURE.md |
| Zod 4 API differs from Zod 3 habits | Unknown until docs read | Read Zod 4 docs first; keep schemas small |
| KfK "7 working days" counting start (incident day vs next day) | Not in brief | Pick one, label `// ASSUMED:` (A-02), log in DECISIONS.md, test with a Friday incident |
| Three lanes depend on the store shape | Medium risk | P2 publishes the Claim/History types by 0:50, before the store is done |
| 50 minutes is tight for 7 catalog items + 5 screens | Medium-high risk | Presets render MUST items only; cut STRETCH first; never cut the guard or tests |
| Second officer's name not in the brief | Known gap | Team picks a fictional name |

## Definition of done

This phase is done when every line below is true and has been *observed*, not assumed:

- [ ] Signed in as a claimant, a new claim is reported and appears in the officer queue.
- [ ] Officer takes it on → requests info → claimant answers → officer approves (and, on another claim, rejects), in preset mode, in both views.
- [ ] An illegal jump via `curl` returns 409 with a plain message; a claimant approving returns 403.
- [ ] The tracker shows every change with who, from, to, reason and time.
- [ ] The queue is sorted by urgency with reason chips; the holder badge matches `§5`.
- [ ] `npm test` passes: status, urgency, deadlines, holder, money, pins, store transaction, guard, i18n parity, number guard, plan validation.
- [ ] `npx playwright test` passes the happy path.
- [ ] Everything committed and pushed; CI green; 1:30 gate row filled in `TASKS.md`.
