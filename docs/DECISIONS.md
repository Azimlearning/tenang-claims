# Architectural Decisions — Tenang

> Record decisions here so they aren't re-debated in future sessions.
> Format: **Decision** → **Why** → **Trade-offs / what was rejected**.
> Canonical one-line list lives in `docs/PRD.md` §7; this file expands the load-bearing ones under the same id.

An ADR is worth writing when the decision (a) is expensive to reverse, (b) will look arbitrary to a future reader, or (c) had a real alternative someone will propose again. Everything else is just a commit message.

Status: written 2026-12-15, before the event. Nothing is built yet. D-01, D-03, D-12, D-13 and D-17 stay one-liners in the PRD.

---

## ADRs

### D-02 · node:sqlite with atomic JSON-file fallback, decided by the 0:25 spike

- **Decision:** Store claims, history and users in `node:sqlite`. At 0:25, a 5-minute spike proves it opens, writes and reads inside a Next.js route handler (`export const runtime = "nodejs"`). If it fails, switch at once to a JSON file with atomic write and log the switch.
- **Why:** Built into Node 24, so nothing to install on Windows. Gives real transactions for D-05 (brief §4).
- **Trade-offs / rejected:** A native SQLite package (install risk on Windows laptops). The JSON fallback has no real transactions; it is only a demo lifeline. Depends on A-06.

### D-04 · State machine is a transition table; illegal jump → HTTP 409

- **Decision:** `src/core/status.ts` holds one table of (from, to, who, reason required). It is the single source of truth for the API and the UI. Every other pair returns HTTP 409 with a plain message.
- **Why:** The brief requires blocking impossible jumps (e.g. Submitted → Approved). A table is easy to test row by row and easy to explain to judges (brief §5).
- **Trade-offs / rejected:** Scattered `if` checks per route (drift, untestable). The brief §1 flow line suggests Info Requested → Approved; the table forbids it — the claimant must answer first (PRD §8, contradiction 5).
- **Carried over:** practice repo returned 409 when a claim was decided twice (idea 4); we generalise it to every illegal transition.

### D-05 · One transaction per status change: claim row + history row

- **Decision:** `store.changeStatus()` updates the claim and inserts a history row (who, from, to, reason, timestamp from the injected clock) in ONE transaction.
- **Why:** "Every status change is saved and shows in the claim's history" (brief §1). One transaction means status and history can never disagree.
- **Trade-offs / rejected:** Writing history in a second call (can be lost on error). Deriving history from logs (no single truth). Practice repo's append-only `audit_log` with UTC timestamps is the model (idea 3).

### D-06 · SLOTS + PINS generative UI

- **Decision:** The model returns only a LayoutPlan: ordered `{ component, slots }` blocks from a vetted catalog, slots bounded by Zod. `mergePins()` overwrites every pinned field from `core/pins.ts`. `numberGuard()` rejects model text containing a number not in the pins. Any failure → the persona's preset, and log why. Unknown component → skip + log.
- **Why:** The screen adapts to stated needs while statuses, actions, deadlines, money, documents and legal text stay identical for everyone (brief §2, §6). The rogue fixture proves it on stage.
- **Trade-offs / rejected:** Letting the model write markup or free text (cannot be verified). Fixed screens per persona only (no adaptivity story). Pattern credited to earlier projects (SLOTS + PINS catalog; number guard from Plant Load Radar) — adapted, not copied.

### D-07 · GENUI_MODE = preset | replay | live; demo runs on preset

- **Decision:** Mode set in `.env.local` (default `preset`) and from a small dev toggle. The UI badge shows "AI plan", "Replayed plan" or "Preset (AI unavailable)".
- **Why:** No network dependency on stage; replay still shows real model output (brief §6, §11).
- **Trade-offs / rejected:** Live-only demo (Wi-Fi and free-tier risk). Practice repo's offline mock mode is the precedent (idea 2).

### D-08 · Live chain: OpenRouter Nemotron free → Anthropic Haiku → preset, 8 s per hop

- **Decision:** (1) OpenRouter via the `openai` npm SDK, `baseURL: https://openrouter.ai/api/v1`, model `nvidia/nemotron-3.5-super-vl:free`; ask for JSON only, validate with Zod, retry once with the error. (2) `@anthropic-ai/sdk`, `claude-haiku-5-5`, tool use with the schema as `input_schema`. (3) The persona preset. 8-second timeout per hop.
- **Why:** Free first; a reliable structured-output backup; never stuck. The model id comes from a check of https://openrouter.ai/api/v1/models on 2026-12-15: `nvidia/nemotron-3.5-super-vl:free` was the only free Nemotron listing `response_format` + `structured_outputs`.
- **Trade-offs / rejected:** `nvidia/nemotron-3.5-lightning:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` list `tools` only — no structured outputs. Free models rotate (A-07). Anthropic costs money per call; it is the backup, not the main path.

### D-09 · Deterministic urgency score with reason chips

- **Decision:** `core/urgency.ts` computes a score from fixed weights (A-04) and returns reason strings shown as chips. The queue sorts descending. An AI suggestion, if any, is a separate labelled hint and never changes the score.
- **Why:** The officer must see why a claim is on top, and the order must be testable (brief §5).
- **Trade-offs / rejected:** AI-ranked queue (unexplainable, not repeatable). Practice repo idea 1: rules may raise urgency, never lower it; the AI cannot override them.

### D-10 · Personas from stated needs; officer view not adaptive

- **Decision:** The claimant picks needs ("Bahasa Malaysia", "Big text", "Show me pictures", "Guide me one step at a time", "I'm in a hurry"). Nothing is inferred from age. Officer screens are dense and fixed.
- **Why:** Respectful and predictable; experts want density (brief §2).
- **Trade-offs / rejected:** Inferring a persona from age or behaviour (stereotyping, untestable).

### D-11 · Demo sign-in + HMAC cookie + guard in every route handler

- **Decision:** The landing page picks a seeded user (Pakcik Ahmad / Aina / Officer Mei Ling). Session is an HMAC-signed cookie via `node:crypto`. `requireRole()` / `requireOwnerOrOfficer()` run in EVERY route handler. A claimant cannot read another's claim or approve: 403.
- **Why:** Real server-side authorisation without building real auth in 3 hours (brief §5, §12).
- **Trade-offs / rejected:** Real auth/OAuth (time, out of scope). Client-side checks only (not security). Secret via `SESSION_SECRET`, random per process if unset (A-05).

### D-14 · Prep kit before the event; no app code pre-written

- **Decision:** This folder holds docs, plans and Claude Code config only. At the event a new empty repo is created; the docs/config are copied in and disclosed in the README integrity note and AI_JOURNAL J-00.
- **Why:** Saves clock time on planning while keeping "everything built today, in this repo" true for code (brief §3, interview).
- **Trade-offs / rejected:** Pre-writing code (breaks integrity). No prep at all (planning eats the 3-hour clock). Depends on A-09.

### D-15 · One `docs/` tree; TASKS.md doubles as STATUS

- **Decision:** Use the brief's `docs/` layout. Drop /newproject's `refdocs/` folder. `TASKS.md` carries the running clock and status.
- **Why:** The brief already names `docs/` files as deliverables. One place to look under time pressure (interview).
- **Trade-offs / rejected:** `refdocs/` layout (two trees, duplicate files). A separate STATUS.md (one more file to keep in sync).

### D-16 · Practice repo: ideas only, no code

- **Decision:** Afif2473/hackathon-practice-1 (Python/FastAPI email triage) contributes ideas only. Credited in the README and in `docs/SOURCES.md`.
- **Why:** Different stack (Python vs Next.js) and the integrity rule: reuse knowledge, never code (brief §3, interview).
- **Trade-offs / rejected:** Extending the Python repo (wrong stack, breaks "built today"). Ideas kept: see SOURCES.md. Not adopted: duplicate detection, email-inbox input.

### D-18 · Guards: secret hook + i18n parity test; AI-USAGE header stays a review rule

- **Decision:** A PreToolUse hook blocks secret literals (OpenRouter + Anthropic key patterns). A Vitest test checks `en.ts` and `ms.ts` have the same keys. The AI-USAGE header is checked in review, not by a hook.
- **Why:** Secrets only in `.env.local` is a hard rule (brief §3). All pinned text lives in `en.ts` / `ms.ts`, so the two must stay in step (brief §5). Team chose these two guards (interview).
- **Trade-offs / rejected:** AI-USAGE header hook (AI recommended it; team declined in the interview). The header is still required by brief §8 — checked in review.

### D-19 · Hook script is Node (`.mjs`), not Python

- **Decision:** `.claude/hooks/check_secrets.mjs` runs on Node.
- **Why:** Node 24 is on every teammate laptop per the brief's "Confirm before 0:20"; Python is not guaranteed (scaffold decision).
- **Trade-offs / rejected:** Python hook (the practice repo is Python, but a missing interpreter would silently break the guard).

---

## Working assumptions (`ASSUMED:`)

Not decisions — guesses made to keep moving. Each one must be confirmed or killed before anything load-bearing is built on it. When one is resolved, delete it here and write a real ADR above.

### ASSUMED business rules (brief §12: "DECISIONS.md lists each ASSUMED rule")

These are illustrative demo rules, not insurer or actuarial rules. Mark them `// ASSUMED:` in code and footnote them in the UI.

| Id | Rule | Where | Confirm by / how |
|---|---|---|---|
| A-01 | Police report due 24 h from incident time | `core/deadlines.ts` | Stays labelled ASSUMED; covered by deadline tests with a fixed clock. Ask an advisor at the event if one is available |
| A-02 | Knock-for-knock notice 7 working days; weekends skipped, public holidays ignored | `core/deadlines.ts` | Stays labelled ASSUMED; log "public holidays ignored" as a known limitation in the README |
| A-03 | Info-request reply window 7 days | `core/deadlines.ts` | Stays labelled ASSUMED; tested with a fixed clock |
| A-04 | Urgency weights: injured +50; not drivable +20; +2/h while waiting on officer, cap 30; police deadline < 6 h with no report +15 | `core/urgency.ts` | Stays labelled ASSUMED (illustrative, not actuarial); table-driven urgency tests |

### Other working assumptions

| Id | Assumption | Confirm by / how |
|---|---|---|
| A-05 | Env var names SESSION_SECRET, OPENROUTER_MODEL, ANTHROPIC_MODEL, TENANG_DB_PATH (default `./data/tenang.db`); unset SESSION_SECRET → random per-process secret with a warning — named at scaffold, not in brief | P0: fresh clone, no `.env.local`, `npm run dev` must start; `.env.example` and `docs/guides/env_setup.md` must agree |
| A-06 | node:sqlite opens/writes/reads inside a Next.js route handler (`runtime = "nodejs"`) on Windows | 0:25 spike. Fail → JSON store (D-02), log it |
| A-07 | `nvidia/nemotron-3.5-super-vl:free` is still listed on event day | 0:20: re-run the OpenRouter models check (https://openrouter.ai/api/v1/models); confirm it still lists `structured_outputs` |
| A-08 | Team names, P1–P4 assignment, build start time | 0:00: fill `<<…>>` blanks in TASKS.md |
| A-09 | Rules allow bringing pre-written planning docs (no code) if disclosed | 0:00: ask the organisers/advisor; if no, drop the kit and plan from `docs/BRIEF.md` only |
| A-10 | `docs/research.md` source is not in this folder; its statistics are unverified | At the event: copy `reports/Hackathon insurance problem insights.md`; verify any statistic before it goes on a slide (brief §11) |

---

## Advisor feedback

Brief §13 Q5: "Anything an advisor (software, QA or business analysis) told us to change." Record each item here and link the ADR it changed.

| Date | Advisor | What they said | What we changed | ADR |
|---|---|---|---|---|
| — | — | nothing yet (2026-12-15) | — | — |
