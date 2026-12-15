# Tenang — Product Requirements Document (PRD)

> Tenang ("calm" in Bahasa Malaysia) is our answer to Problem A, Claims Express. It is a local web app. A claimant reports a motor accident and follows it like a parcel. A claims officer works an urgency-sorted queue. The claimant screens adapt to the needs the claimant states (language, big text, pictures, one step at a time, in a hurry). Statuses, deadlines, money and legal text stay pinned in code, so the AI can never change them. Full brief: `docs/BRIEF.md`.

- **Owner:** Team Tenang (P1–P4; names TBD, A-08)
- **Users:** Claimants reporting a motor accident (demo personas: Pakcik Ahmad, 68, Shah Alam, BM + big text + one step at a time; Aina, 24, Petaling Jaya, English + "in a hurry"). Claims officers working the queue (demo persona: Officer Mei Ling). All fictional (`docs/BRIEF.md §2`).
- **Status:** Scaffolded 2026-12-15 — pre-implementation. No app code exists. Live status: `TASKS.md`.
- **Last updated:** 2026-12-15
- **Source of record:** [SOURCES.md](SOURCES.md)
- **Founding context:** `docs/BRIEF.md` (the team brief, verbatim); practice repo https://github.com/Afif2473/hackathon-practice-1 (ideas only, D-16); the 2026-12-15 prep interview (outcomes in D-14…D-19, A-08, A-09)

---

## 1. Context & Hard Constraints

These are confirmed from `docs/BRIEF.md §0, §3, §4` and the 2026-12-15 interview. They drive every downstream decision.

| Constraint | Value | Consequence |
|---|---|---|
| Clock | 3 hours, hard limit. Freeze at 2:30. Demo 5 min + 5 min questions | Cut order in §6; must-haves gate at 1:30; no new features after 2:30 |
| Run mode | Local only, one command (`npm run dev`) | No hosting; CI builds and tests, never deploys (D-13) |
| Clean clone | `git clone && npm ci && npm run dev` must work, seed loads on first run | Zero required env vars; preset GenUI is the default (D-07, A-05) |
| Integrity | Everything built at the event, in the new repo. Reuse domain knowledge and credited patterns only | This folder is a prep kit: docs/config only, disclosed (D-14, A-09) |
| Data & branding | Fake data only. No organiser/sponsor names or logos. No real insurer branding | Seed is fictional; theme is our own "Calm Sea" palette |
| Platform | Windows laptops, Node 24 (observed v24.11.0 on the prep laptop) | `node:sqlite` needs no native install (D-02); hooks are Node `.mjs` (D-19) |
| AI budget | Free tier first (OpenRouter Nemotron `:free`), Anthropic as paid backup | Live AI is optional; preset fallback always works (D-08) |
| Secrets | Only in `.env.local`; `.env.example` has blank values; never log keys | Secret-literal hook (D-18) |
| Deliverables | Public repo with commits from every teammate; app; AI_JOURNAL.md; README.md; pitch/slides.md by 2:30; docs/ | Each teammate commits under their own name (D-17) |
| Code rules | AI-USAGE header in every source file; every line explainable; check library APIs against current docs | Review rule, not a hook (D-18) |

---

## 2. Product Principles

1. **Facts are pinned; the AI never decides facts.** The model picks layout and tone. Code owns statuses, allowed actions, deadlines, money, required documents and legal text (D-06).
2. **Must-haves before wow.** The full flow works in preset mode, without AI, before any bonus or live AI work (gate 1:30).
3. **Every change is auditable.** Each accepted status change writes a history row in the same transaction (D-05).
4. **Adapt to stated needs, never to age.** The claimant chooses their needs. We never infer a persona (D-10).
5. **Experts want density.** The officer view is dense and not adaptive (D-10).
6. **Rules beat guesses.** Urgency is a deterministic score with reasons. An AI hint is labelled and never changes the score (D-09).
7. **The demo never depends on the network.** Preset is the default mode; live AI falls back to preset (D-07, D-08).
8. **Every line is explainable by a teammate.** If nobody can explain it, simplify or delete it (`docs/BRIEF.md §3`).

---

## 3. Architecture

Short summary only. Detail lives in [ARCHITECTURE.md](ARCHITECTURE.md).

Layers: a pure core (`src/core`) holds all business rules. Route handlers (`src/app/api`) guard, validate with Zod, call the core, and write through the store (`src/db`). The GenUI pipeline (`src/genui`) builds claimant screens from a validated plan.

```
Browser ─ claimant screens (adaptive) · officer screens (dense)
   │
   ▼
src/app/api/*  ── auth/guard (requireRole / requireOwnerOrOfficer) ── Zod input
   │                                  403 if not allowed
   ├─► src/core   status table · urgency · deadlines · holder · money · pins · clock
   │              illegal transition → 409 + plain message
   └─► src/db/store  changeStatus() = claim row + history row, ONE transaction

GenUI (claimant screens):
 stated needs ─► plan (preset | replay | live) ─► Zod ─► mergePins ─► numberGuard ─► renderer
                 live = OpenRouter → Anthropic → preset, 8 s per hop     │ any failure
                                                                         └─► persona preset + log
```

### 3.1 Components

Module map from `docs/BRIEF.md §5`. Tests sit next to source as `*.test.ts`; one Playwright happy path in `e2e/`.

| Module | Path | Holds | Rules |
|---|---|---|---|
| Core | `src/core` | `status`, `urgency`, `deadlines`, `holder`, `money`, `pins`, `clock` | Pure. No React, no AI, no I/O. Injected Clock (D-03) |
| Store | `src/db` | `store` (repository, `changeStatus()`), `seed` | One transaction per change (D-05). node:sqlite or JSON fallback (D-02) |
| Auth | `src/auth` | `session` (demo sign-in, HMAC cookie), `guard` | Guard called in every route handler (D-11) |
| GenUI | `src/genui` | `catalog`, `plan` (LayoutPlan, mergePins, numberGuard), `presets`, `replay/`, `live`, `renderer` | Unknown component → skip + log (D-06) |
| i18n | `src/i18n` | `en.ts`, `ms.ts` | All legal/warning/pinned text, pre-approved. AI picks keys, never writes them. Key-parity test (D-18) |
| App | `src/app` | Claimant routes, officer routes, `api/` | Thin: guard, validate, call core/store |
| Mascot | `src/components/mascot/Nyu.tsx` | SVG sea turtle with moods | Absent on officer screens |

### 3.2 Data & state

Kept at the level `docs/BRIEF.md` states. Fields marked `ASSUMED:` are implied by a rule but not named in the brief; settle them in P1 and log them.

**claims**

| Field | Source |
|---|---|
| id, status | brief §1, §5 |
| owner (claimant user) | brief §5 `requireOwnerOrOfficer` |
| assignee (officer, empty until taken on) | brief §5 transition table |
| what, when (incident time), where, description | brief §1 form |
| photo (optional) | brief §1 |
| injured, car drivable, police report filed | `ASSUMED:` fields implied by the urgency and deadline rules (brief §5) |
| money values in integer sen (MYR) | brief §5 `money.ts`. `ASSUMED:` which money fields exist is not stated |

**history** (one row per accepted change, written in the same transaction): claim id, who, from, to, reason, timestamp from the injected clock (brief §5). The officer's question and the claimant's answer are the `reason` of their rows.

**users** (seeded, no sign-up): role `claimant` or `officer`, display name. Seed: 12 fictional claims across all statuses, 2 claimants (Pakcik Ahmad, Aina), 2 officers (Officer Mei Ling + one more, name chosen at the event) (brief §5).

**Session:** HMAC-signed cookie only; no session table (D-11).

**Statuses and holder** (brief §5):

| Status | Waiting on | Next allowed |
|---|---|---|
| Submitted | Officer (unassigned) | In Review (an officer takes it on) |
| In Review | Officer (the assignee) | Info Requested, Approved, Rejected (assignee, reason required) |
| Info Requested | You (the claimant) | In Review (owner answers; answer required) |
| Approved, Rejected | Nobody | — terminal |

Every other pair → HTTP 409. Money is stored as integer sen and formatted only at the edge (D-12).

---

## 4. Modules / Feature Areas

| Area | Feature | Priority | Phase |
|---|---|---|---|
| Claimant | Report form: what, when, where, description; optional photo | MUST | P1 |
| Claimant | Status + history page that reads like a parcel tracker | MUST | P1 |
| Claimant | Answer "Can you send us more information?" | MUST | P1 |
| Officer | Queue, most urgent first, reason chips, waiting-on badge | MUST | P1 |
| Officer | Open a claim, read it, take it on | MUST | P1 |
| Officer | Request info / approve / reject, each with a reason | MUST | P1 |
| Platform | Transition table, 409 on illegal jumps, history per change | MUST | P0–P1 |
| Platform | Demo sign-in, role + ownership guard (403) | MUST | P1 |
| GenUI catalog | StepCard, CompactForm, ClaimTracker, HolderBadge, DeadlineClock, TowWarning, BuddyTip | MUST | P1 |
| GenUI catalog | PhotoChecklist, RouteExplainer, CallMeCard | STRETCH | P2 |
| GenUI modes | preset (demo default) | MUST | P1 |
| GenUI modes | replay fixtures + `rogue.json` (guard blocks "3 days", "RM 50,000") | Wow | P2 |
| GenUI modes | live (OpenRouter → Anthropic → preset) | Wow | P2 |
| Bonus (official) | AI reads the description and suggests a priority or summary (labelled hint only) | Bonus | P2 |
| Bonus (official) | Dashboard: open claims, waiting > 3 days, workload per officer | Bonus | P2 |
| Bonus (official) | Notifications when the status changes | Bonus | P2 |
| Wow | Nyu moods + motion; `/demo/compare` side by side; demo clock fast-forward | Wow | P2 |

Never cut: state machine, history, both views, pins + guard, tests, README + journal.

---

## 5. Non-Goals

Explicitly out of scope. Revisit only by adding an ADR that says why.

- Real authentication or sign-up. Demo sign-in picks a seeded user (brief §5).
- Hosting or deployment. Local run only; CI never deploys (brief §3).
- Real insurer integration, real insurer branding, real personal data (brief §3).
- Real payments or payout processing. "Approved" is a status only. Replies never confirm coverage, liability or payout (practice idea 6).
- Public-holiday calendars. KfK counting skips weekends only (brief §5, A-02).
- Email-inbox ingestion. Tenang is a form, not an inbox (practice repo, not adopted).
- Duplicate detection. Not in Problem A's must-haves (practice repo, not adopted).
- Photo analysis or photo storage beyond the optional upload (brief §1).
- Inferring personas from age or any other signal (brief §2).
- An adaptive officer view (brief §2).
- Languages beyond English and Bahasa Malaysia (LayoutPlan `language: en | ms`, brief §6).
- AI-written legal or warning text, or AI changes to the urgency score (brief §5, §6).
- App code written before the event (D-14).

---

## 6. Build Roadmap

Times are minutes from build start (`<<HH:MM>>`, A-08). Live progress: `TASKS.md`. Plans: `docs/plans/`.

| Phase | Scope | Exit criteria |
|---|---|---|
| PE — Prep kit (before event) | Docs, config, plans; no app code | This scaffold exists and passes the token/ignore checks |
| P0 — Skeleton runs (0:00–0:40) | Scope, repo, scaffold, status table tests, spike, CI | Scope agreed; repo created; `npm run dev` serves the sign-in page; `core/status.ts` table tests green; node:sqlite spike decided (0:25); CI workflow green |
| P1 — Must-haves green without AI (0:40–1:30) | Store, guards, API, seed, urgency, holder, deadlines, GenUI MUST catalog + presets, both views | GATE 1:30: full Submitted → In Review → Info Requested → In Review → Approved/Rejected flow works in preset mode in both views; illegal jumps 409; every change in history; tests pass; committed |
| P2 — Wow layer (1:30–2:00) | Live/replay/rogue, dashboard, Nyu, compare page, extra tests | Live/replay/rogue fixtures; dashboard; Nyu moods; `/demo/compare`; persona-invariance + injection tests |
| P3 — Harden, freeze & hand-in (2:00–3:00) | Limits, auth tests, responsive, docs, rehearsal | Input limits; 403/409 tests; 390/768/1440 px; docs done; FREEZE 2:30; backup video; 2 rehearsals; fresh-clone `npm ci && npm run dev` check; brief §12 checklist |

Cut order (cut from the top first): CallMeCard → RouteExplainer → PhotoChecklist → Notifications → Dashboard → Live mode (keep replay) → side-by-side page.

---

## 7. Decision Log

Canonical one-line list. Load-bearing entries are expanded as ADRs in [DECISIONS.md](DECISIONS.md) under the same id.

| # | Decision | Why |
|---|---|---|
| D-01 | Next.js App Router + TypeScript, one process, `npm run dev` | One command, one language (brief §4) |
| D-02 | node:sqlite with atomic JSON-file fallback, decided by the 0:25 spike | Real transactions, nothing to install (brief §4) |
| D-03 | Pure deterministic core in `src/core` with injected Clock — no React/AI/I-O | Fully unit-testable; demo fast-forward (brief §5) |
| D-04 | State machine is a transition table, single source of truth; illegal jump → HTTP 409 with a plain message | Blocks impossible jumps by construction (brief §5) |
| D-05 | Each accepted status change writes claim row + history row in ONE transaction | History can never drift from status (brief §5) |
| D-06 | SLOTS + PINS: model returns only a LayoutPlan over a vetted catalog; mergePins overwrites pins; numberGuard rejects numbers not in pins; any failure → persona preset + log | AI shapes the screen, never the facts (brief §6) |
| D-07 | GENUI_MODE = preset \| replay \| live; the demo runs on preset | No network risk on stage (brief §6) |
| D-08 | Live chain: OpenRouter `nvidia/nemotron-3.5-super-vl:free` (JSON, Zod, 1 retry) → Anthropic `claude-haiku-5-5` (tool use, input_schema) → preset; 8 s per hop | Free first, reliable backup, never stuck (brief §4/§6 + OpenRouter check 2026-12-15) |
| D-09 | Deterministic urgency score with reason chips; AI suggestion is a labelled hint that never changes the score | Explainable queue order (brief §5) |
| D-10 | Personas come from stated needs, never inferred age; the officer view is dense and NOT adaptive | Respect and predictability (brief §2) |
| D-11 | Demo sign-in picks a seeded user; HMAC-signed cookie via node:crypto; requireRole / requireOwnerOrOfficer in EVERY route handler | Real server-side checks without real auth (brief §5) |
| D-12 | Money is integer sen (MYR), formatted only at the edge | No float errors (brief §5) |
| D-13 | Local run only; GitHub Actions runs npm ci, lint, typecheck, test — never deploys | Brief asks for a local run (brief §3) |
| D-14 | Prep kit before the event; event repo starts empty; docs/config copied in at the event and disclosed; no app code pre-written | Saves clock time, keeps integrity (interview) |
| D-15 | One `docs/` tree (brief layout); TASKS.md doubles as STATUS; /newproject's `refdocs/` dropped | One place to look (interview) |
| D-16 | Practice repo: ideas only, no code, credited in README | Different stack; integrity rule (interview + brief §3) |
| D-17 | Event repo Azimlearning/tenang-claims, public; teammates added as collaborators, each commits under own name | Deliverable + collaboration score (interview) |
| D-18 | Guards: secret-literal PreToolUse hook (OpenRouter + Anthropic patterns) + i18n key-parity Vitest test; the AI-USAGE header stays a review rule, no hook | Team chose the two highest-risk guards (interview) |
| D-19 | Hook script is Node (`.mjs`), not Python | Node 24 is on every teammate laptop per brief's "Confirm before 0:20"; Python is not guaranteed (scaffold decision) |

---

## 8. Open Questions

Unresolved. Anything marked `ASSUMED:` is a working assumption, not a confirmed fact — it may be wrong, and it must be confirmed before anything load-bearing is built on it. How to confirm each: [DECISIONS.md](DECISIONS.md#working-assumptions-assumed).

| Id | Assumption |
|---|---|
| A-01 | `ASSUMED:` Police report due 24 h from incident time — illustrative demo rule (brief §5 labels it ASSUMED) |
| A-02 | `ASSUMED:` Knock-for-knock notice 7 working days; weekends skipped, public holidays ignored (brief §5) |
| A-03 | `ASSUMED:` Info-request reply window 7 days (brief §5) |
| A-04 | `ASSUMED:` Urgency weights: injured +50; not drivable +20; +2/h while waiting on officer, cap 30; police deadline < 6 h with no report +15 — illustrative, not actuarial (brief §5) |
| A-05 | `ASSUMED:` Env var names SESSION_SECRET, OPENROUTER_MODEL, ANTHROPIC_MODEL, TENANG_DB_PATH (default `./data/tenang.db`); if SESSION_SECRET is unset a random per-process secret is generated with a warning — named at scaffold, not in brief |
| A-06 | `ASSUMED:` node:sqlite opens/writes/reads inside a Next.js route handler (`export const runtime = "nodejs"`) on Windows — the 0:25 spike decides |
| A-07 | `ASSUMED:` `nvidia/nemotron-3.5-super-vl:free` is still listed on event day (free models rotate) — recheck at 0:20 |
| A-08 | `ASSUMED:` Team names, P1–P4 assignment and build start time — not given yet |
| A-09 | `ASSUMED:` Hackathon rules allow bringing pre-written planning docs (no code) if disclosed — confirm with organisers/advisor at 0:00 |
| A-10 | `ASSUMED:` `docs/research.md` source (`reports/Hackathon insurance problem insights.md`) is not in this folder — copy at event; its statistics are unverified |

Also open: data-model fields marked `ASSUMED:` in §3.2 (settle in P1); the second seeded officer's name.

**Contradictions found**

| # | Conflict | Resolution |
|---|---|---|
| 1 | Brief "new empty repo at the event / built today" vs scaffolding now | Resolved: prep kit, disclosed (D-14). A-09 still open |
| 2 | Brief `docs/` layout vs /newproject `refdocs/` | Resolved: merged into `docs/` (D-15) |
| 3 | "Enhance the practice repo" vs brief's fresh Next.js stack | Resolved: ideas only (D-16) |
| 4 | Practice pitch skill says 5 min + 3 min Q&A; brief says 5 + 5 | Resolved: brief wins |
| 5 | Brief §1 flow line "Info Requested → Approved / Rejected" reads as a direct edge; §5 table forbids it | Resolved: the table wins (Info Requested → In Review only) |

---

## 9. Glossary

| Term | Meaning |
|---|---|
| FNOL | First notice of loss: the first report of a claim |
| Claimant | The customer reporting the accident and following the claim |
| Officer / assignee | Claims officer. The assignee is the officer who took the claim on (Submitted → In Review) |
| Holder ("waiting on") | Who must act next: Officer, You (the claimant) or Nobody. Derived from status in `core/holder.ts` |
| Knock-for-knock (KfK) | Claiming from your own insurer; needs notice within 7 working days (A-02) |
| NCD | No-claim discount. Missing the KfK notice can cost it (brief §2) |
| Pins | Facts code owns and the AI can never change: statuses, allowed actions, deadlines, money, required documents, legal and warning text. Built by `buildPins(claim, now)` |
| Slots | The bounded, Zod-checked fields of a catalog component that the model may set (tone, order, density, …) |
| LayoutPlan | The model's only output: language, text scale, pace, 1–8 catalog blocks, up to 4 buddy lines |
| Number guard | `numberGuard()`: rejects model-written text containing a number not in the pins |
| preset / replay / live | GenUI modes. Preset = hand-authored plan per persona (the brief also calls it "synthetic"). Replay = recorded model output. Live = real calls with fallback |
| sen | 1/100 of a ringgit (MYR). All money is stored as integer sen |
| Nyu | The sea-turtle buddy mascot ("penyu"); claimant screens only |
