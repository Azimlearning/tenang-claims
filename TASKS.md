# Tenang — Tasks, clock and build status

> **Read this first to know where we are.** This file is the brief's running clock (`docs/BRIEF.md §0`) and the project STATUS file in one (D-15). Update it at every gate and at the end of every work block. Phases and scope come from `docs/PRD.md §6`.

**Build philosophy:** must-haves green without AI first, then the wow layer. If a task runs over its time, cut in the order below (`docs/BRIEF.md §0, §10`).

**Right now (2026-12-15):** PE done. **P1 in progress.** Code is being built before the event and brought to it (C1, D-14 amended). P0 items are partly in place; the P0 gate is not formally passed.

---

## Clock

**Build started at `<<HH:MM>>`** (A-08) · **Feature freeze at 2:30** · Demo 5 min + 5 min questions.

| Gate | Planned (from start) | Wall-clock | Actual | Status |
|---|---|---|---|---|
| Scope agreed (§13 answered) | 0:20 | `<<fill>>` | — | 🔶 |
| node:sqlite spike decided | 0:25 | `<<fill>>` | Plain Node 24.11 works; route-handler check pending | 🔶 |
| Skeleton runs (P0 exit) | 0:40 | `<<fill>>` | — | 🔶 |
| Must-haves gate (P1 exit) | 1:30 | `<<fill>>` | — | ⬜ |
| Wow layer done (P2 exit) | 2:00 | `<<fill>>` | — | ⬜ |
| **FREEZE** — no new features | 2:30 | `<<fill>>` | — | ⬜ |
| Hand-in (P3 exit) | 3:00 | `<<fill>>` | — | ⬜ |

## Team lanes

Names not given yet (A-08). Everyone commits under their own name (D-17).

| Lane | Role | Name |
|---|---|---|
| P1 | Lead, GenUI | — |
| P2 | Backend | — |
| P3 | Frontend | — |
| P4 | QA, docs, pitch | — |

## Answers to `docs/BRIEF.md §13`

| # | Question | Answer so far |
|---|---|---|
| 1 | Team names, roles, start time | — (A-08) |
| 2 | Nemotron `:free` id; keys in `.env.local`? | `nvidia/nemotron-3.5-super-vl:free` checked 2026-12-15; recheck on event day (A-07). Keys: `<<fill>>` |
| 3 | Mascot | Nyu the sea turtle (kept) |
| 4 | Repo + who creates it | Azimlearning/tenang-claims, public (D-17). Created by: — |
| 5 | Advisor feedback | nothing yet — `<<fill>>` |
| 6 | Bring pre-built code? | Team decision C1 (real build brought in). Organisers' view unconfirmed (A-09 superseded) — ask at 0:00 |

---

## Phase checklist

| Phase | Scope | Window | Status |
|---|---|---|---|
| PE | Prep: docs, config, plans; real build brought in (D-14 amended) | before event | ✅ Done — docs and config written; see verification ledger |
| P0 | Skeleton runs | 0:00–0:40 | 🔶 In progress — gate not formally passed (see table below) |
| P1 | Must-haves green without AI | 0:40–1:30 | 🔶 **In progress (current)** — core, store, guard, GenUI plan layer and route handlers exist in `src/`; not yet run end to end |
| P2 | Wow layer | 1:30–2:00 | ⬜ Not started (AI triage/draft and keyword net are code stubs/partial) |
| P3 | Harden, freeze & hand-in | 2:00–3:00 | ⬜ Not started |

Status vocabulary — use these exactly, and never round up:
- ⬜ **Not started**
- 🔶 **In progress** — say precisely what works and what doesn't
- ✅ **Done** — built *and* verified. If it compiles but was never run, it is not done.
- ⛔ **Blocked** — name the blocker and who/what unblocks it

Plans: `docs/plans/` · how-to: `docs/execution/` (same filenames).

---

## P0 items (gate not formally passed)

| # | Item | Lane | Window | Status |
|---|---|---|---|---|
| 0.1 | Organisers' view on bringing pre-built code (A-09 superseded) | P1 | 0:00–0:05 | ⬜ ask at the event |
| 0.2 | §13 answers + names + start time | P1 | 0:00–0:20 | 🔶 Q2–Q4, Q6 filled; names and start time open |
| 0.3 | Repo created, teammates added | P4 | 0:00–0:10 | ⬜ not checked |
| 0.4 | Docs and code brought in = first commit | P4 | 0:05–0:15 | ⬜ no commit made by this lane |
| 0.5 | Nemotron id rechecked | P1 | by 0:20 | 🔶 checked 2026-12-15 (J-01); event-day recheck open (A-07) |
| 0.6 | Next.js scaffold (16.5.1, `cacheComponents` off, D-20) | P1 | 0:20–0:28 | 🔶 `package.json` and `next.config.ts` present; `npm run build` not run by this lane |
| 0.7 | Tailwind primitives + Calm Sea tokens (D-22) | P1 | 0:28–0:35 | 🔶 `ui/primitives.tsx` and `globals.css` present; not visually checked |
| 0.8 | Nyu placeholder | P1 | 0:35–0:40 | 🔶 `src/components/mascot/Nyu.tsx` present; not checked in a browser |
| 0.9 | Scripts `typecheck` + `test` | P1 | 0:28 | ✅ scripts present; `npm run test` run on 2026-12-15 (see ledger) |
| 0.10 | `core/status.ts` table tests | P2 | 0:20–0:40 | ✅ `src/core/status.test.ts`: 39 passing (2026-12-15) |
| 0.11 | node:sqlite spike | P2 | 0:25–0:30 | 🔶 works in plain Node 24.11 (ExperimentalWarning); route-handler check pending (A-06) |
| 0.12 | Layout shell, sign-in picker, route stubs | P3 | 0:28–0:40 | 🔶 pages and layout present under `src/app`; not run (picker replaced by password sign-in in P4, D-23) |
| P5 | Home (property) cover beside car cover (D-30): cover choice, four home incident types, address, home rules PENDING REVIEW | team, 2026-12-15 | — | 🔶 code, unit tests and live API checks done; home rules and documents not yet approved by a teammate; Playwright e2e not run in the sandbox |
| P6 | Claims checked against the claimant's own policy (D-38): policy chooser, line and plate/address from the policy, period and cover checks, policy cards, AI review cap | user request, 2026-12-15 | — | 🔶 code, unit tests and live API checks done; plans, coverage table and limits are ASSUMED (A-13) and not approved by a teammate; Playwright e2e updated, not run in the sandbox; browser look of the new screens not checked |
| P7 | Buy a dummy policy (car and home covers) on the D-38 policy system; claims above the sum insured are flagged for the officer (D-39) | user request, 2026-12-15 | — | 🔶 code, 383 unit tests and live API checks done (buy, plate check, tampered cover, over-sum refusal, within-limit claim, policy pages); demo prices are ASSUMED (A-13); browser look not checked |
| P4 | Password sign-in (D-23) and hash chain on history and logins (D-24) | team, 2026-12-15 | — | 🔶 code, unit tests and live API checks done; `npm run build` blocked in the sandbox by Google Fonts (see changelog) |
| Notifications | Status-change emails (D-29) | Afif2473, 2026-12-15 | — | ✅ code, unit tests and live run against a local SMTP server done; user reported 2026-12-15 that Mailtrap and the mail functions work (not re-run by Claude) |
| 0.13 | `.env.example` + ignore check | P4 | 0:15–0:20 | 🔶 `.env.example` written; `.gitignore` merged; ignore check not run |
| 0.14 | CI workflow | P4 | 0:20–0:35 | ⬜ no `.github/` folder yet |
| 0.15 | Seed persona copy, English | P4 | 0:20–0:40 | 🔶 `src/i18n/en.ts` present; no `ms.ts` (Bahasa Malaysia dropped, D-21) |
| 0.16 | First three commits | P4, P1, P2 | by 0:40 | ⬜ |

---

## P1 — Must-haves (current phase)

Exit gate (`docs/PRD.md §6`): full Submitted → In Review → Info Requested → In Review → Approved/Rejected flow in preset mode in both views; illegal jumps 409; every change in history; tests pass; committed.

| Item | Status |
|---|---|
| Transition table + tests | ✅ 39 passing (2026-12-15) |
| Store `changeStatus` (claim + history, one transaction), seed | 🔶 code present; transaction-failure test not written |
| Demo session + role/ownership guard | 🔶 code present (`src/auth`); guard tests not verified |
| Route handlers under `src/app/api` | 🔶 present; not run end to end |
| Claimant and officer pages | 🔶 present; not run in a browser |
| Urgency, deadlines, holder, money, pins | 🔶 code and test files present; test results in the ledger |
| GenUI plan layer (pins, number guard, presets) | 🔶 code present; test files present |
| Full flow in both views (gate 1:30) | ⬜ not yet verified |

---

## When behind — cut order (`docs/BRIEF.md §10`)

Cut from the top first. Write the time in "Cut so far" when you cut, and log it in `docs/DECISIONS.md`.

| # | Cut | Cut so far |
|---|---|---|
| 1 | CallMeCard | — |
| 2 | RouteExplainer | — |
| 3 | PhotoChecklist | — |
| 4 | Notifications | — |
| 5 | Dashboard | — |
| 6 | Live mode (keep replay) | — |
| 7 | Side-by-side page (switch personas live instead) | — |

**Never cut:** the state machine · history · both views · the pins and guard · tests · README and journal.

---

## Verification ledger

What has actually been run, not what has been written.

| Date | What was verified | How | Result |
|---|---|---|---|
| 2026-12-15 | State-machine unit tests | `npx vitest run` (first run, before other lanes added files) | 39 passed (1 file) |
| 2026-12-15 | Full unit suite after other lanes' files appeared | `npx vitest run` | 205 passed, 16 files |
| 2026-12-15 | Secret hook | Stdin JSON piped to `node .claude/hooks/check_secrets.mjs`: planted OpenRouter-shaped key → exit 2; clean file → exit 0; garbage stdin → exit 0; `.env.local` → exit 0 | As stated |
| 2026-12-15 | Template-token check (grep for the template-brace pattern over CLAUDE.md, README.md, TASKS.md, AI_JOURNAL.md, docs, .claude) | Run at end of session; see changelog entry |

---

## Known gaps

- **Not run end to end.** `npm run dev`, `npm run build`, the claimant and officer flow, and the Playwright e2e are unverified. The e2e test is not written.
- **Test coverage is partial.** `docs/TESTING.md` lists the status of each planned file; only the files named in the ledger have run.
- **No CI workflow** (`.github/` absent on 2026-12-15).
- **`next.config.ts`** does not set `cacheComponents: false` explicitly. It is off by Next's default.
- **`docs/research.md` source is missing** (A-10). Verify any statistic before it goes on a slide.
- **Names, P1–P4 assignment and build start time are not known** (A-08).
- **Organisers' view on pre-built code is unconfirmed** (A-09 superseded). Ask at 0:00.
- **Public SVGs from create-next-app** (`public/next.svg`, `public/vercel.svg`) are template defaults; check against the no-branding rule.
