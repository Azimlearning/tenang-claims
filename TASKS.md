# Tenang — Tasks, clock and build status

> **Read this first to know where we are.** This file is the brief's running clock (`docs/BRIEF.md §0`) and the project STATUS file in one (D-15). Update it at every gate and at the end of every work block. Phases and scope come from `docs/PRD.md §6`. Don't reorder phases without updating this file and saying why (CLAUDE.md "keep docs current").

**Build philosophy:** must-haves green without AI first, then the wow layer. If a task runs over its time, cut in the order below — don't push on (`docs/BRIEF.md §0, §10`).

**Right now:** nothing is built. Prep kit scaffolded 2026-12-15 (D-14). At the event, the new repo Azimlearning/tenang-claims starts empty; copy the kit in, then start P0 from `docs/plans/2026-12-15-p0-skeleton.md`.

---

## Clock

**Build started at `<<HH:MM>>`** (A-08) · **Feature freeze at 2:30** · Demo 5 min + 5 min questions.
Times are minutes from build start. Fill the wall-clock column the moment the start time is known.

| Gate | Planned (from start) | Wall-clock | Actual | Status |
|---|---|---|---|---|
| Scope agreed (§13 answered) | 0:20 | `<<fill>>` | — | ⬜ |
| node:sqlite spike decided | 0:25 | `<<fill>>` | — | ⬜ |
| Skeleton runs (P0 exit) | 0:40 | `<<fill>>` | — | ⬜ |
| Must-haves gate (P1 exit) | 1:30 | `<<fill>>` | — | ⬜ |
| Wow layer done (P2 exit) | 2:00 | `<<fill>>` | — | ⬜ |
| **FREEZE** — no new features | 2:30 | `<<fill>>` | — | ⬜ |
| Hand-in (P3 exit) | 3:00 | `<<fill>>` | — | ⬜ |

## Team lanes

Names not given yet (A-08). If we are 3, P4's work is split across the others (`docs/BRIEF.md §0`). Everyone commits under their own name (D-17).

| Lane | Role | Name |
|---|---|---|
| P1 | Lead, GenUI | — |
| P2 | Backend | — |
| P3 | Frontend | — |
| P4 | QA, docs, pitch | — |

## Answers to `docs/BRIEF.md §13` (fill at 0:00–0:20)

| # | Question | Answer so far |
|---|---|---|
| 1 | Team names, roles, start time | — (A-08) |
| 2 | Nemotron `:free` id; keys in `.env.local`? | `nvidia/nemotron-3.5-super-vl:free` checked 2026-12-15 — recheck by 0:20 (A-07). Keys: `<<fill>>` |
| 3 | Mascot | Nyu the sea turtle (kept) |
| 4 | Repo + who creates it | Azimlearning/tenang-claims, public (D-17). Created by P4 lane: — |
| 5 | Advisor feedback | nothing yet — `<<fill>>` |

---

## Phase checklist

| Phase | Scope | Window | Status |
|---|---|---|---|
| PE | Prep kit: docs + agent config, no code (D-14) | before event | 🔶 In progress — scaffold written; main session verifies (token + ignore checks) |
| P0 | Skeleton runs | 0:00–0:40 | ⬜ Not started |
| P1 | Must-haves green without AI | 0:40–1:30 | ⬜ Not started |
| P2 | Wow layer | 1:30–2:00 | ⬜ Not started |
| P3 | Harden, freeze & hand-in | 2:00–3:00 | ⬜ Not started |

Status vocabulary — use these exactly, and never round up:
- ⬜ **Not started**
- 🔶 **In progress** — say precisely what works and what doesn't
- ✅ **Done** — built *and* verified. If it compiles but was never run, it is not done.
- ⛔ **Blocked** — name the blocker and who/what unblocks it

Plans: `docs/plans/` · how-to: `docs/execution/` (same filenames).

---

## P0 — Skeleton runs (current phase)

Exit gate: scope agreed; repo created; `npm run dev` serves the sign-in page; `core/status.ts` table tests green; node:sqlite spike decided (0:25); CI workflow green. Steps and Verify commands: `docs/execution/2026-12-15-p0-skeleton.md`.

| # | Item | Lane | Window | Approach | Status |
|---|---|---|---|---|---|
| 0.1 | Organiser OK for bringing the prep kit | P1 | 0:00–0:05 | Ask organisers/advisor (A-09). If "no": start the repo without the kit, use it only as notes | ⬜ |
| 0.2 | §13 answers + names + start time | P1 | 0:00–0:20 | Fill the tables above | ⬜ |
| 0.3 | Repo created, teammates added | P4 | 0:00–0:10 | Azimlearning/tenang-claims, public, empty (D-17) | ⬜ |
| 0.4 | Prep kit copied in = first commit | P4 | 0:05–0:15 | Disclosure commit message; README integrity note + AI_JOURNAL J-00 | ⬜ |
| 0.5 | Nemotron id rechecked | P1 | by 0:20 | `curl` the OpenRouter models list, filter for nemotron (A-07) | ⬜ |
| 0.6 | Next.js scaffold | P1 | 0:20–0:28 | Current create-next-app; read `--help` first; scaffold into a temp subfolder | ⬜ |
| 0.7 | shadcn init + Calm Sea theme tokens | P1 | 0:28–0:35 | Read current shadcn docs first; colours from `docs/BRIEF.md §7` | ⬜ |
| 0.8 | Nyu placeholder | P1 | 0:35–0:40 | Static SVG stub in `src/components/mascot/Nyu.tsx` | ⬜ |
| 0.9 | Scripts `typecheck` + `test` (to add) | P1 | 0:28 | `tsc --noEmit`, `vitest run` | ⬜ |
| 0.10 | `core/status.ts` — tests first | P2 | 0:20–0:40 | Failing table test for all 5 allowed + 20 refused pairs, then implement | ⬜ |
| 0.11 | node:sqlite spike | P2 | 0:25–0:30 | Route handler with `export const runtime = "nodejs"` (A-06); decide D-02 | ⬜ |
| 0.12 | Layout shell, sign-in picker, route stubs | P3 | 0:28–0:40 | Picker lists the 3 demo personas; not wired to a session yet (P1 phase) | ⬜ |
| 0.13 | `.env.example` + ignore check | P4 | 0:15–0:20 | Matches `docs/guides/env_setup.md`; `.env.local` and `data/` ignored | ⬜ |
| 0.14 | CI workflow | P4 | 0:20–0:35 | GitHub Actions: npm ci, lint, typecheck, test — never deploys (D-13) | ⬜ |
| 0.15 | Seed persona copy, BM + EN | P4 | 0:20–0:40 | Picker + need labels + tow warning text in `src/i18n/en.ts`, `ms.ts`; a BM speaker reviews | ⬜ |
| 0.16 | First three commits | P4, P1, P2 | by 0:40 | Named in the P0 execution doc (`docs/BRIEF.md §13`) | ⬜ |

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

What has actually been run, not what has been written. A row here needs a real command and a real result.

| Date / time | What was verified | How | Result |
|---|---|---|---|
| — | — | — | nothing verified yet |

---

## Known gaps

- **No code exists.** Every phase except PE is ⬜. Nothing here has been run.
- **`docs/research.md` source is missing** (A-10). Copy `reports/Hackathon insurance problem insights.md` in at the event; its statistics are unverified — verify any number before it goes on a slide.
- **Names, P1–P4 assignment and build start time are not known** (A-08). Lanes say "—"; the clock says `<<HH:MM>>`.
- **Organiser confirmation of the prep kit is open** (A-09). Ask at 0:00, before the first commit.
- **No file-structure doc yet.** Write one only once a real tree exists; until then `docs/BRIEF.md §5` is the intended layout, not a description of anything built.
