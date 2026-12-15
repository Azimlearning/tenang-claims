# Tenang

A calm motor-claims tracker. The claimant's screen adapts to their stated needs, the facts stay pinned, and the officer gets an urgency-sorted queue.

**Status: In progress — code being built 2026-12-15.** The code was written before the event and is brought to it (see the integrity statement). What runs today is listed in [`TASKS.md`](TASKS.md). Anything marked *planned* is not yet verified.

## Problem chosen

**Problem A, Claims Express.** Sam's car is hit in a car park. Sam phones the insurer, is told "we'll email you", then hears nothing for a week. Claims officers work from a shared inbox and a spreadsheet, and nobody can see which claims are urgent or stuck. The task: a web app where the claimant reports the accident and follows its progress, and a claims officer works through claims quickly. Must-have flow: Submitted → In Review → Info Requested → Approved / Rejected, with impossible jumps blocked and every change kept in history (`docs/BRIEF.md §1`).

## What Tenang is

"Tenang" means calm in Bahasa Malaysia. The app itself is English only (D-21). Our angle (`docs/BRIEF.md §2`):

- **A claim that adapts to whoever reports it, while the facts stay pinned.** The claimant picks needs ("Big text", "Show me pictures", "Guide me one step at a time", "I'm in a hurry"). The UI changes steps, depth and layout. Statuses, allowed actions, deadlines, money, required documents and legal text are pinned in code.
- **"Waiting on whom".** Every claim shows who holds it now (You / Officer) and until when.
- **Nyu**, a calm sea-turtle buddy, guides the claimant and gives the rogue tow-truck warning.
- **The officer side stays dense and expert.** It is not adaptive.
- **AI helps the officer, never decides.** It suggests a triage hint and drafts a message the officer edits. Urgency is a rule-based score.

Personas come from stated needs, never inferred age (D-10).

## Features

| Feature | Tier | Phase (plan) |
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
| Dashboard: open, waiting > 3 days, workload per officer | Bonus | P2 |
| Email on every status change, through a Mailtrap sandbox inbox (D-29) | Bonus | P2 |
| Live + replay GenUI modes, rogue-AI fixture | Wow layer | P2 |
| Side-by-side page `/demo/compare` | Wow layer | P2 |
| PhotoChecklist, RouteExplainer, CallMeCard | Stretch | P2 if time |
| AI triage hint for officers (labelled; never changes the urgency score) | Bonus, ported from practice repo (C3) | P2 |
| AI-drafted message the officer edits, then sends (template draft if AI is down) | Bonus, ported (C3) | P2 |
| Keyword safety net: can only raise urgency; safe offline fallback | Bonus, ported (C3) | P2 |
| Duplicate flag (same policy + date) and stats | Bonus, ported (C3) | P2 |
| Policies (D-38): every claim is filed under the claimant's own fictional policy; the policy fixes the plate or address and the dates, errors refuse impossible input, flags warn that an officer decides cover | Bonus, user request | P6 |

Cut order if behind: CallMeCard → RouteExplainer → PhotoChecklist → Notifications → Dashboard → Live mode (keep replay) → side-by-side page. Never cut: state machine, history, both views, pins + guard, tests, README + journal.

## How to run

Requirements: Node 24 (for built-in `node:sqlite`) and npm. No API keys needed for the default preset mode.

```bash
npm ci
npm run dev
# then open http://localhost:3000
```

| Command | What it runs |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm run test` | Vitest unit tests |
| `npm run test:e2e` | Playwright end-to-end (needs the dev server; test not written yet) |

Repo: Azimlearning/tenang-claims (public, D-17).

Seed data loads on the first run: 12 fictional claims (TN-1001 to TN-1012), 2 claimants, 2 officers.

## Demo accounts (fictional)

Sign in at the landing page with a username (the id below) and password `demo1234` (D-23). Set `DEMO_PASSWORD` in `.env.local` to change it. Every sign-in attempt and every history change is hash-chained (D-24).

| Account (user id) | Role | Stated needs |
|---|---|---|
| Pakcik Ahmad (`ahmad`), 68, Shah Alam | Claimant | Big text, one step at a time, show me pictures |
| Aina (`aina`), 24, Petaling Jaya | Claimant | "I'm in a hurry" |
| Officer Mei Ling (`meiling`) | Claims officer | — (officer view is not adaptive) |
| Officer Daniel (`daniel`) | Claims officer | — (officer view is not adaptive) |

All people, claims and numbers are made up.

## GenUI modes

Set `GENUI_MODE` in `.env.local` (D-07). Default: `preset`.

| Mode | What happens | Network |
|---|---|---|
| `preset` (default) | Hand-authored plan per persona. **The demo runs on this.** | None |
| `replay` | Recorded model responses from JSON fixtures | None |
| `live` | OpenRouter `nvidia/nemotron-3.5-super-vl:free` → Anthropic `claude-haiku-5-5` → preset; 8 s per hop (D-08) | Yes |
| `rogue` | On-stage fixture: an AI plan that tries to change pinned facts ("3 days", "RM 50,000"). The guard blocks it | None |

In every mode the plan is Zod-validated, pins are merged over it and the number guard checks it. Any failure falls back to the persona preset and is logged (D-06).

## Environment

None required for preset mode. Optional keys and settings are listed in [`docs/guides/env_setup.md`](docs/guides/env_setup.md) and [`.env.example`](.env.example): `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `GENUI_MODE`, `SESSION_SECRET`, `TENANG_DB_PATH`, `MAILTRAP_SMTP_USER`, `MAILTRAP_SMTP_PASS`, `APP_BASE_URL`. Secrets go only in `.env.local`, which is never committed.

## Known limitations

- Deadline rules are **ASSUMED / illustrative**, not legal advice: police report 24 h (A-01), knock-for-knock notice 7 working days (A-02), info reply 7 days (A-03).
- Working days skip weekends only. **Public holidays are ignored.**
- Urgency weights are illustrative, not actuarial (A-04).
- **Demo auth only**: shared demo password, signed cookie, no sign-up, no password reset, no MFA, no rate limit on login attempts. Not production auth (D-23).
- **Hash chain key**: the history HMAC key is in the database unless `HISTORY_HMAC_KEY` is set outside it. Someone with full database access can rewrite a chain (D-24).
- **Emails** go to a Mailtrap sandbox, or to the console if no credentials are set. A failed email retries only when the next event happens, up to 3 attempts (D-29).
- **Local run only.** No hosting. CI builds and tests, never deploys (D-13).
- Free models rotate. The Nemotron id was listed on 2026-12-15 and must be rechecked on event day (A-07). Preset mode does not depend on it.
- Storage is `node:sqlite`, or an atomic JSON file if the route-handler check fails (D-02, A-06).
- **English only.** Bahasa Malaysia was dropped by the team (D-21).
- Fake data only. Research statistics are unverified until checked (`docs/research.md`, A-10).

## Integrity statement

- **Timing.** The app code was written before the event, on 2026-12-15, by the team's decision: "Real build here, bring it" (D-14). It was not built at the event. This conflicts with brief §3's rule that everything is built today, in this repo. The team accepted that risk, and says so here. The organisers' view on pre-written code is not confirmed (A-09, superseded).
- **Earlier work.** One teammate built a claims platform before (Java): domain knowledge only, never code.
- **Practice repo.** Afif2473/hackathon-practice-1 is the feature reference (D-16). Its ideas are ported into this Next.js app. No code is copied from it.
- **AI use.** Logged in [`AI_JOURNAL.md`](AI_JOURNAL.md). Every source file carries an `AI-USAGE` header (`docs/BRIEF.md §8`). Overrides are recorded there, and the "why" lines are written by teammates.

## Credits

Earlier-project patterns (ideas re-implemented, no code copied, `docs/BRIEF.md` References):

| Pattern | From | Used for |
|---|---|---|
| SLOTS + PINS generative UI | GenUI-Education (Synapse catalog; pins merged over model props) | Adaptive claimant UI |
| Number guard | plant-load-radar writer guard | `numberGuard()` on model text |
| Verifier with audit-logged override | FinAgent | Credited per brief §3; not in the MUST scope |

Practice repo `Afif2473/hackathon-practice-1` (feature reference, ideas only, no code, D-16): rules may raise urgency but never lower it; safe fallback and offline mock mode; append-only audit log; 409 on an illegal decision; normal / messy / urgent demo inputs; replies never confirm coverage, liability or payout; untrusted text inside a delimited block; fake AI client in tests; SCQA pitch "must mention" list; AI triage hint; AI-drafted message; duplicate flag and stats.

Libraries (see `docs/SOURCES.md` for status):

| Library | Licence |
|---|---|
| Motion | MIT |
| Lucide icons | ISC |
| canvas-confetti | ISC |
| Geist font (not yet used) | OFL |
| Next.js, React, Tailwind CSS 4, Zod 4, Vitest, Playwright, `openai` SDK, `@anthropic-ai/sdk` | Check at install and record in `docs/SOURCES.md` |
| Nyu mascot | Our own inline SVG |

shadcn/ui was planned and then dropped for plain Tailwind primitives (D-22).

## Project layout

```text
CLAUDE.md  README.md  TASKS.md  AI_JOURNAL.md  .gitignore  .env.example
.claude/   settings.json  memory/  hooks/check_secrets.mjs  agents/doc-keeper.md  commands/
docs/      BRIEF.md PRD.md DECISIONS.md CHANGELOG.md SOURCES.md ARCHITECTURE.md
           TESTING.md SECURITY.md EIGHT-QUESTIONS.md research.md guides/ plans/ execution/
pitch/     slides.md
src/       core/ (status urgency deadlines holder money pins clock keywords)
           db/ (store seed)   auth/ (session guard)   server/ (http)
           genui/ (plan presets source live replay/)   ai/ (triage draft providers)
           i18n/ (en)   app/ (claimant + officer routes, api/)
           components/ (mascot/Nyu.tsx, ui/primitives.tsx)
e2e/       Playwright happy path (planned; not written yet)
```

## Documentation

| Doc | What's in it |
|---|---|
| [`TASKS.md`](TASKS.md) | Build clock, phases, gates; doubles as status |
| [`docs/PRD.md`](docs/PRD.md) | Scope, phases, decision one-liners |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Why things are the way they are; ASSUMED rules |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | Session-by-session history |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Layers, state machine, GenUI pipeline |
| [`docs/TESTING.md`](docs/TESTING.md) | Test inventory and how to run |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Threats and controls |
| [`docs/EIGHT-QUESTIONS.md`](docs/EIGHT-QUESTIONS.md) | Draft answers to the judges' eight questions |
| [`docs/guides/env_setup.md`](docs/guides/env_setup.md) | Every environment variable |
| [`docs/guides/checklist.md`](docs/guides/checklist.md) | Pre-ship checklist |
| [`AI_JOURNAL.md`](AI_JOURNAL.md) | What we asked the AI; accepted, challenged, overrode |
| [`pitch/slides.md`](pitch/slides.md) | 5-minute pitch (Marp) |
| [`CLAUDE.md`](CLAUDE.md) | Operating brief for AI sessions |

## Licence

Not chosen yet. Decide at the event before the final push.
