# Execution — P1 Must-haves green without AI (0:40–1:30)

> Plan: `docs/plans/2026-12-15-p1-must-haves.md`. Tasks run top to bottom. Each task carries its own **Verify** step, and a task is not done until its Verify actually passes — not when the code compiles.
> If reality diverges from this doc, **edit this doc** (CLAUDE.md rule 4). A stale execution doc is worse than none.

## Before starting

- [ ] P0 gate passed and recorded in `TASKS.md` (dev serves `/`, status tests green, CI green, D-02 decided).
- [ ] `GENUI_MODE` is `preset` or unset. **No AI calls in this phase** — not even a "quick test".
- [ ] Lanes run in parallel; task numbers give the order *within* a lane. Commit small, under your own name.
- [ ] Libraries touched here: Next.js, Zod 4, node:sqlite (or the JSON store), Vitest, Playwright, shadcn. Each task says "read current docs" — do it.

---

### T1 · P2 · 0:40–0:50 · `core/clock.ts` + shared types

- Files: `src/core/clock.ts` (Clock interface, `systemClock`, `fixedClock`), Claim / HistoryEntry types (put them where `docs/ARCHITECTURE.md` says; record it there).
- Publish the types by 0:50 so P1 and P3 can build against them.
- **Verify:** `npm run typecheck` exits 0; P1 and P3 confirm they have imported the types.

### T2 · P2 · 0:45–0:55 · `core/deadlines.ts` + tests (A-01..A-03)

- Police report = incident + 24 h · info-reply = request + 7 days · KfK notice = 7 working days, weekends skipped, holidays ignored.
- Counting start for "7 working days" is not in the brief: choose, mark `// ASSUMED:`, log in DECISIONS.md. Test a Friday incident with the expected date written by hand.
- **Verify:** `npm test -- src/core/deadlines.test.ts` green; every test uses `fixedClock`, none reads the real time.

### T3 · P2 · 0:50–1:00 · `core/urgency.ts`, `core/holder.ts`, `core/money.ts` + tests

- Urgency (A-04): injured +50 · not drivable +20 · +2/h while waiting on the officer, cap 30 · police deadline < 6 h with no report +15. Return score **and** reason keys (chips). No AI input (D-09).
- Cases: 10 h waiting → +20; 20 h → +30 (cap); Info Requested (waiting on claimant) → no time points.
- Holder: the `§5` table, plus due time where one applies. Money: integer sen only, format at the edge (D-12); reject non-integers.
- **Verify:** `npm test -- src/core` green.

### T4 · P1 · 0:45–0:55 · `core/pins.ts` — `buildPins(claim, now)`

- Returns statuses, allowed actions (from `status.ts`), deadlines, money, required documents, legal/warning text **keys**. Persona is not an input.
- **Verify:** `npm test -- src/core/pins.test.ts` green: same claim + same clock → deep-equal output twice.

### T5 · P2 · 0:55–1:10 · `db/store.ts` with transactional `changeStatus` (D-05)

1. Read the current `node:sqlite` docs (transactions, in-memory DBs) — do not use memory. If D-02 chose JSON: atomic write = temp file + rename.
2. `changeStatus(claimId, to, actor, reason)`: check with `core/status.ts`, then write claim row + history row (who, from, to, reason, clock time) in ONE transaction. DB path from `TENANG_DB_PATH` (default `./data/tenang.db`, A-05). Delete the P0 spike route.
3. Tests: accepted change → 1 new history row; refused change → nothing written; a forced failure after the claim write → claim unchanged (rollback).
- **Verify:** `npm test -- src/db/store.test.ts` green · `ls src/app/api/spike` → no such directory.

### T6 · P2 · 1:00–1:05 · `db/seed.ts` — loads on first run

- 12 fictional claims across all 5 statuses (include normal / messy / urgent descriptions), claimants Pakcik Ahmad + Aina, officers Mei Ling + one more fictional officer (team picks the name). Fake data only. Seed runs when the DB is empty.
- **Verify:** `npm test -- src/db/seed.test.ts` (12 claims, every status present, 2 + 2 users) green · delete `data/tenang.db`, restart dev, the officer queue shows 12 claims.

### T7 · P2 · 1:00–1:10 · `auth/session.ts` + `auth/guard.ts` (D-11)

1. Read the current Next.js docs on cookies in route handlers and the Node `crypto` HMAC docs — do not use memory.
2. Demo sign-in picks a seeded user; HMAC-signed cookie. No `SESSION_SECRET` → random per-process secret + a console warning (A-05). Never log the secret.
3. `requireRole()`, `requireOwnerOrOfficer()`. Tests: claimant reading another's claim → 403; claimant approving → 403; tampered cookie → rejected.
- **Verify:** `npm test -- src/auth` green.

### T8 · P2 · 1:05–1:20 · API route handlers (Zod + 409/403)

1. Read current Next.js route handler docs and Zod 4 docs — do not use memory.
2. Proposed routes (record the final list in ARCHITECTURE.md): `POST /api/session`, `GET/POST /api/claims`, `GET /api/claims/[id]`, `POST /api/claims/[id]/status`. Every handler: guard first, then Zod-parse input, then call the store. Illegal → 409 + plain message; forbidden → 403.
- **Verify** (fill ids from the seed; port from `npm run dev`):
```bash
B=http://localhost:3000; jar=$(mktemp)
curl -s -c $jar -X POST $B/api/session -H "content-type: application/json" -d '{"userId":"<<officer id>>"}'
curl -s -b $jar -o /dev/null -w "%{http_code}\n" -X POST $B/api/claims/<<Submitted claim id>>/status -H "content-type: application/json" -d '{"to":"Approved","reason":"x"}'   # → 409
```
  Repeat signed in as a claimant on another claimant's claim → `403`. Body failing Zod → `400` (status code is our choice, not the brief's — log it).

### T9 · P4 · 0:40–1:10 · i18n complete + key-parity test (D-18)

- Files: `src/i18n/en.ts`, `src/i18n/ms.ts` (all P1 screen text, legal/warning text, status names, reason-chip labels), `src/i18n/parity.test.ts` (same key set, both directions; no empty strings).
- AI may pick keys at runtime, never write them (`§5`). BM lines reviewed by a BM speaker.
- **Verify:** `npm test -- src/i18n` green; delete one key from `ms.ts` locally → the test fails → restore.

### T10 · P1 · 0:55–1:10 · `genui/plan.ts` — LayoutPlan, `mergePins`, `numberGuard` (D-06)

1. Read Zod 4 docs — do not use memory. Schema per `docs/BRIEF.md §6` sketch (1–8 blocks, buddyLines ≤ 4 × 140 chars).
2. `mergePins` overwrites every pinned field from `buildPins`. `numberGuard` rejects model text with a number not in the pins.
3. Tests: `src/genui/number-guard.test.ts` (extra numbers rejected, dropped pinned numbers rejected, clean text passes — `§6`; include "3 days" and "50,000"); `src/genui/plan-validation.test.ts` (unknown component, 9 blocks, bad slots → preset + logged reason).
- **Verify:** `npm test -- src/genui` green.

### T11 · P1 + P3 · 1:00–1:20 · Catalog MUST items, presets, renderer

- `src/genui/catalog.tsx`: StepCard, CompactForm, ClaimTracker, HolderBadge, DeadlineClock, TowWarning, BuddyTip, each with a Zod slot schema. P3 owns the visuals, P1 the schemas.
- `src/genui/presets.ts`: one plan per persona, chosen from **stated needs** (D-10): "one step at a time" → StepCard flow; "in a hurry" → CompactForm; BM → `ms`; Big text → `large`.
- `src/genui/renderer.tsx`: renders a validated plan; unknown component → skip + log. Badge: "Preset".
- **Verify:** `npm run typecheck` exits 0 · `/claim/new` renders differently for the two need sets (look) · `npm test -- src/genui` still green.

### T12 · P3 · 1:00–1:15 · Claimant report flow (`/claim/new`)

- Need chooser (5 needs) → preset plan → fields what / when / where / description, plus injured, drivable, police report yes/no (they feed urgency and deadlines). Submit → `POST /api/claims` → go to `/claim/[id]`.
- **Verify:** sign in as Aina, submit a claim → the tracker opens showing Submitted and "Waiting on: Officer".

### T13 · P3 · 1:10–1:20 · Tracker + answer info (`/claim/[id]`)

- ClaimTracker (every history row: who, from, to, reason, time), HolderBadge, DeadlineClock. When Info Requested and you own it: answer form → Info Requested → In Review with the answer as reason.
- **Verify:** on a seeded Info Requested claim, answer → status In Review, a new history row, holder "Officer".

### T14 · P3 · 1:05–1:25 · Officer queue + claim actions

- `/officer`: dense table, urgency desc, reason chips, holder, status. Not adaptive, no Nyu (D-10).
- `/officer/claim/[id]`: take on / request info / approve / reject, each with a reason box; show only actions `core/status.ts` allows; show the 409 message if refused.
- **Verify:** as Mei Ling, the top row has the highest score; take on → request info → (claimant answers) → approve, each visible in history.

### T15 · P4 · 1:10–1:28 · Playwright happy path

1. Read the current Playwright docs (install, `webServer` config) — do not use memory. Install as they say.
2. `e2e/happy-path.spec.ts`: claimant reports → officer takes on → requests info → claimant answers → officer approves → tracker shows every step.
- **Verify:** `npx playwright test` → 1 passed.

### T16 · all · 1:30 · GATE

- **Verify:** `npm run lint && npm run typecheck && npm test && npx playwright test` all exit 0 · walk the full flow by hand in both views · push · CI green · gate row in `TASKS.md`. Not green → cut per `TASKS.md`; never start P2 on a red gate.

---

## Wrap-up (do not skip)

- [ ] `TASKS.md` — phase table and clock updated, verification ledger updated with what was actually run (test counts from the real output)
- [ ] `docs/CHANGELOG.md` — session entry added
- [ ] `docs/DECISIONS.md` — KfK counting rule, route list, any new decision, any resolved `ASSUMED:`
- [ ] This doc updated to match what actually happened
- [ ] `AI_JOURNAL.md` entry for every meaningful AI ask this phase (Why left as — for the teammate)
- [ ] AI-USAGE header on every new source file (`docs/BRIEF.md §8`)
