# The eight questions (draft)

> The judges ask these eight (`docs/BRIEF.md §3`). Answers below are **planned answers, drafted 2026-12-15 and updated the same day for the team's decisions C1–C6**.
> Confirm every bullet against what was built during P3. Delete anything we did not do. The same answers go on the slides.

## 1. Team operation

**Planned answer (draft — confirm against what was built)**
- Four people in fixed lanes (`docs/BRIEF.md §10`): P1 lead + GenUI, P2 backend, P3 frontend, P4 QA, docs and pitch. Names: <<P1>>, <<P2>>, <<P3>>, <<P4>> (A-08).
- Lanes own folders, so we rarely touch the same file: P2 `src/core` `src/db` `src/auth`; P1 `src/genui`; P3 `src/app` `src/components`; P4 `e2e/` `docs/` `pitch/`.
- Each teammate commits under their own name to Azimlearning/tenang-claims (D-17).
- Hard gates at 0:40, 1:30, 2:30 freeze. If a task overruns we cut in the agreed order, not push on.

**Evidence to link at the event**
- GitHub contributors page and commit history (commits from every teammate).
- `TASKS.md` lane columns with owner per task.

## 2. Work tracking

**Planned answer (draft — confirm against what was built)**
- `TASKS.md` is the single board: running clock, phase gates P0–P3, owner and status per task (D-15).
- `AI_JOURNAL.md` logs every meaningful AI ask: accepted, challenged or overrode, and why.
- `docs/CHANGELOG.md` records what changed per session; `docs/DECISIONS.md` records why.
- Cuts are logged with the time and the reason.

**Evidence to link at the event**
- `TASKS.md` at freeze (gate times hit or missed, honestly).
- `AI_JOURNAL.md` entry count and the one real override (J-<<id>>).
- `docs/CHANGELOG.md`.

## 3. Architecture

**Planned answer (draft — confirm against what was built)**
- A pure deterministic core (`src/core`) with an injected clock: status, urgency, deadlines, holder, money, pins (D-03).
- The state machine is a transition table, the single source of truth; illegal jumps → 409 (D-04).
- Each status change writes the claim row and a history row in one transaction (D-05).
- Generative UI is SLOTS + PINS: the model picks a layout from a vetted catalog; code pins the facts; a number guard blocks invented numbers (D-06).

**Evidence to link at the event**
- `docs/ARCHITECTURE.md` (rewritten in P3 to match the code) and its diagrams.
- `src/core/status.ts` transition table.

## 4. Technology stack

**Planned answer (draft — confirm against what was built)**
- Next.js 16.5.1 App Router + TypeScript, one process, `npm run dev` (D-01). React 19, Tailwind CSS 4 with plain primitives (no shadcn/ui, D-22), Motion, Lucide. `cacheComponents` off (D-20).
- Zod 4: one schema language for API input, AI output and component slots.
- `node:sqlite` built into Node 24, so nothing native to install; JSON-file fallback if the 0:25 spike fails (D-02).
- Live AI: OpenRouter `nvidia/nemotron-3.5-super-vl:free` → Anthropic `claude-haiku-5-5` → preset (D-08). Demo runs on preset (D-07).
- Vitest + Playwright; GitHub Actions for lint, typecheck, test (D-13).

**Evidence to link at the event**
- `package.json` with real installed versions; README credits with licences.
- `docs/DECISIONS.md` D-02 spike result.

## 5. Responsive design (desktop, tablet, mobile)

**Planned answer (draft — confirm against what was built)**
- Claimant flow is mobile-first; officer queue is desktop-first and still readable on a tablet (`docs/BRIEF.md §7`).
- Checked at 390, 768 and 1440 px wide.
- Contrast ≥ 4.5:1, and ≥ 7:1 in "Big text" mode. Motion respects `prefers-reduced-motion`.
- "Big text" and "one step at a time" are real layout changes, not just zoom.

**Evidence to link at the event**
- Screenshots at 390 / 768 / 1440 px for claimant tracker and officer queue (<<add paths>>).
- Contrast check result (<<tool + numbers>>).

## 6. Quality

**Planned answer (draft — confirm against what was built)**
- Lint and typecheck in CI on every push; CI never deploys (D-13).
- Every source file carries an `AI-USAGE` header; AI-written blocks are marked and reviewed by a named teammate (`docs/BRIEF.md §8`).
- Rule: every line must be explainable by a teammate, or it is simplified or deleted.
- English only, no Bahasa Malaysia copy (D-21). A secret-literal hook blocks API keys before they reach a file (D-18).
- Fresh-clone `npm ci && npm run dev` check before hand-in.

**Evidence to link at the event**
- Green CI run link.
- A file showing the `AI-USAGE` header and a `HUMAN-OVERRIDE` comment with its journal id.

## 7. Automated tests

**Planned answer (draft — confirm against what was built)**
- Table-driven state machine tests written first: every allowed pair and every refused pair.
- Core: urgency, deadlines with an injected clock, holder, money, pins.
- Concept proofs: persona-invariance, number guard, plan validation, prompt injection.
- Authorisation: 403 when a claimant reads another's claim or approves; 409 on an illegal jump.
- One Playwright happy path through the full flow in preset mode.

**Evidence to link at the event**
- Test count: <<fill at 2:30>> Vitest, <<fill at 2:30>> Playwright (from the real run).
- `docs/TESTING.md` inventory with statuses updated.

## 8. Security

**Planned answer (draft — confirm against what was built)**
- Server-side role and ownership checks in every route handler; 403 tested (D-11).
- HMAC-signed session cookie; Zod validation and length limits on all input.
- Claim description is untrusted: passed in a delimited data block; pins + number guard stop it changing facts.
- Keys only in `.env.local`, never logged; a secret hook blocks key literals (D-18, D-19).
- Honest limit: demo sign-in, not production auth. Local only. Fake data only.

**Evidence to link at the event**
- `docs/SECURITY.md` threat table with statuses updated.
- The rogue-AI demo moment ("Blocked by guard" chip) and `injection.test.ts`.
- Result of the pre-push secret and branding search.
