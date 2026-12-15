# Tenang

A calm motor-claims tracker. The claimant's screen adapts to their stated needs, the facts stay pinned, and the officer gets an urgency-sorted queue.

**Status: prep kit (2026-12-15) — no application code yet. Built at the event in Azimlearning/tenang-claims.** Everything marked *planned* is intended, not built.

## Problem chosen

**Problem A, Claims Express.** Sam's car is hit in a car park. Sam phones the insurer, is told "we'll email you", then hears nothing for a week. Claims officers work from a shared inbox and a spreadsheet, and nobody can see which claims are urgent or stuck. The task: a web app where the claimant reports the accident and follows its progress, and a claims officer works through claims quickly. Must-have flow: Submitted → In Review → Info Requested → Approved / Rejected, with impossible jumps blocked and every change kept in history (`docs/BRIEF.md §1`).

## What Tenang is

"Tenang" means calm in Bahasa Malaysia. Our angle (`docs/BRIEF.md §2`):

- **A claim that adapts to whoever reports it, while the facts stay pinned.** The claimant picks needs ("Bahasa Malaysia", "Big text", "Show me pictures", "Guide me one step at a time", "I'm in a hurry"). The UI changes components, steps, depth and language. Statuses, allowed actions, deadlines, money, required documents and legal text are pinned in code.
- **"Waiting on whom".** Every claim shows who holds it now (You / Officer) and until when.
- **Nyu**, a calm sea-turtle buddy, guides the claimant and gives the rogue tow-truck warning.
- **The officer side stays dense and expert.** It is not adaptive.

Personas come from stated needs, never inferred age (D-10).

## Main features (all planned)

| Feature | Tier | Planned phase |
|---|---|---|
| Report form: what, when, where, description; photo optional | MUST (brief §1) | P1 |
| Parcel-style status + history page | MUST | P1 |
| Answer "Can you send us more information?" | MUST | P1 |
| Officer queue, most urgent first, with reason chips | MUST | P1 |
| Open a claim, take it on | MUST | P1 |
| Request info / approve / reject, each with a reason | MUST | P1 |
| Illegal jumps refused with HTTP 409; every change in history | MUST | P0–P1 |
| Adaptive claimant UI (SLOTS + PINS), preset mode | Tenang core, never cut | P1 |
| Holder badge, deadline countdown, tow warning, Nyu tips | Tenang core (MUST catalog items) | P1 |
| AI priority hint / short summary (hint only, never changes the score) | Bonus (brief §1) | P2 |
| Dashboard: open, waiting > 3 days, workload per officer | Bonus | P2 |
| Notifications on status change | Bonus | P2 |
| Live + replay GenUI modes, rogue-AI fixture | Wow layer | P2 |
| Side-by-side page `/demo/compare` | Wow layer | P2 |
| PhotoChecklist, RouteExplainer, CallMeCard | Stretch | P2 if time |

Cut order if behind: CallMeCard → RouteExplainer → PhotoChecklist → Notifications → Dashboard → Live mode (keep replay) → side-by-side page. Never cut: state machine, history, both views, pins + guard, tests, README + journal.

## How to run (planned)

**It does not run yet.** The commands below will work once phase P0 lands in the event repo.

Requirements: Node 24 (for built-in `node:sqlite`), npm, git. No API keys needed for the default preset mode.

```bash
git clone https://github.com/Azimlearning/tenang-claims.git
cd tenang-claims
npm ci && npm run dev
# open the local URL that Next.js prints
```

Seed data is planned to load on first run (12 fictional claims, 2 claimants, 2 officers).

## Demo accounts (fictional, planned)

Sign-in is a demo picker: choose a seeded user, no password (D-11).

| Account | Role | Stated needs |
|---|---|---|
| Pakcik Ahmad, 68, Shah Alam | Claimant | Bahasa Malaysia, big text, one step at a time |
| Aina, 24, Petaling Jaya | Claimant | English, "I'm in a hurry" |
| Officer Mei Ling | Claims officer | — (officer view is not adaptive) |

All people, claims and numbers are made up. The second seeded officer has no name yet.

## GenUI modes (planned)

Set `GENUI_MODE` in `.env.local` (D-07). A small dev toggle in the header is also planned.

| Mode | What happens | Network |
|---|---|---|
| `preset` (default) | Hand-authored plan per persona. **The demo runs on this.** | None |
| `replay` | Recorded model responses from JSON fixtures, including the rogue fixture | None |
| `live` | OpenRouter `nvidia/nemotron-3.5-super-vl:free` → Anthropic `claude-haiku-5-5` → preset; 8 s per hop (D-08) | Yes |

In every mode the plan is Zod-validated, pins are merged over it and the number guard checks it. Any failure falls back to the persona preset and is logged (D-06). A badge shows "AI plan", "Replayed plan" or "Preset (AI unavailable)".

## Environment

None required for preset mode. Optional keys and settings are listed in [`docs/guides/env_setup.md`](docs/guides/env_setup.md) and [`.env.example`](.env.example): `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `GENUI_MODE`, `SESSION_SECRET`, `TENANG_DB_PATH`. Secrets go only in `.env.local`, which is never committed.

## Known limitations (planned design)

- Deadline rules are **ASSUMED / illustrative**, not legal advice: police report 24 h (A-01), knock-for-knock notice 7 working days (A-02), info reply 7 days (A-03).
- Working days skip weekends only. **Public holidays are ignored.**
- Urgency weights are illustrative, not actuarial (A-04).
- **Demo auth only**: pick a seeded user, signed cookie. Not production auth.
- **Local run only.** No hosting. CI builds and tests, never deploys (D-13).
- Free models rotate. The Nemotron id was listed on 2026-12-15 and may be gone on event day (A-07). Preset mode does not depend on it.
- Storage is `node:sqlite` unless the 0:25 spike fails; then an atomic JSON file (D-02).
- English and Bahasa Malaysia only. Fake data only.
- Research statistics are unverified until checked (`docs/research.md`).

## Credits

Earlier-project patterns (ideas re-implemented at the event, no code copied — `docs/BRIEF.md` References):

| Pattern | From | Used for |
|---|---|---|
| SLOTS + PINS generative UI | GenUI-Education (Synapse catalog; pins merged over model props) | Adaptive claimant UI |
| Number guard | plant-load-radar writer guard | `numberGuard()` on model text |
| Verifier with audit-logged override | FinAgent | Credited per brief §3; exact use confirmed at the event |

Practice repo `Afif2473/hackathon-practice-1` (ideas only, no code, D-16): rules may raise urgency but never lower it; safe fallback + offline mock mode; append-only audit log; 409 on an illegal decision; normal / messy / urgent demo inputs; replies never confirm coverage, liability or payout; untrusted text inside a delimited block; fake AI client in tests; SCQA pitch "must mention" list.

Libraries (planned):

| Library | Licence |
|---|---|
| shadcn/ui | MIT |
| Motion | MIT |
| Lucide icons | ISC |
| Geist font | OFL |
| canvas-confetti | ISC |
| Next.js, React, Tailwind CSS 4, Zod 4, Vitest, Playwright, `openai` SDK, `@anthropic-ai/sdk` | Licence recorded at install |
| Nyu mascot | Our own inline SVG |

## Integrity statement

Everything is built at the event in this repo. These planning docs were prepared before the event and are disclosed here (D-14). One teammate built a claims platform before (Java): domain knowledge only, never code. No code from the practice repo. AI use is logged in [`AI_JOURNAL.md`](AI_JOURNAL.md) and marked in every source file with an `AI-USAGE` header.

## Project layout (planned)

```text
CLAUDE.md  README.md  TASKS.md  AI_JOURNAL.md  .gitignore  .env.example
.claude/   settings.json  memory/  hooks/check_secrets.mjs  agents/doc-keeper.md  commands/
docs/      BRIEF.md PRD.md DECISIONS.md CHANGELOG.md SOURCES.md ARCHITECTURE.md
           TESTING.md SECURITY.md EIGHT-QUESTIONS.md research.md guides/ plans/ execution/
pitch/     slides.md
src/       core/ (status urgency deadlines holder money pins clock)   db/ (store seed)
           auth/ (session guard)   genui/ (catalog plan presets replay/ live renderer)
           i18n/ (en ms)   app/ (claimant + officer routes, api/)   components/mascot/Nyu.tsx
e2e/       Playwright happy path          (src/ and e2e/ do not exist yet)
```

## Documentation

| Doc | What's in it |
|---|---|
| [`TASKS.md`](TASKS.md) | Build clock, phases, gates; doubles as status |
| [`docs/PRD.md`](docs/PRD.md) | Scope, phases, decision one-liners |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Why things are the way they are; ASSUMED rules |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | Session-by-session history |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Planned layers, state machine, GenUI pipeline |
| [`docs/TESTING.md`](docs/TESTING.md) | Planned test inventory and how to run |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Planned threats and controls |
| [`docs/EIGHT-QUESTIONS.md`](docs/EIGHT-QUESTIONS.md) | Draft answers to the judges' eight questions |
| [`docs/guides/env_setup.md`](docs/guides/env_setup.md) | Every environment variable |
| [`docs/guides/checklist.md`](docs/guides/checklist.md) | Hand-in checklist |
| [`AI_JOURNAL.md`](AI_JOURNAL.md) | What we asked the AI; accepted, challenged, overrode |
| [`pitch/slides.md`](pitch/slides.md) | 5-minute pitch (Marp) |
| [`CLAUDE.md`](CLAUDE.md) | Operating brief for AI sessions |

## Licence

Not chosen yet. Decide at the event before the final push.
