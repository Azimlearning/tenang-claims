# Execution — P3 Harden, freeze & hand-in (2:00–3:00)

> Plan: `docs/plans/2026-12-15-p3-harden-freeze.md`. Tasks run top to bottom. Each task carries its own **Verify** step, and a task is not done until its Verify actually passes — not when the code compiles.
> If reality diverges from this doc, **edit this doc** (CLAUDE.md rule 4). A stale execution doc is worse than none.

## Before starting

- [ ] The 2:00 gate is recorded in `TASKS.md`, including what was cut.
- [ ] A second laptop is free for the fresh-clone check at ~2:35.
- [ ] Names of organisers/sponsors and real insurer brands to search for are known to P4 — typed into the terminal only, **never saved into the repo**.
- [ ] Shell: Git Bash. Search commands use `git grep` / `git ls-files`, so only tracked files are checked.

---

### T1 · P2 · 2:00–2:15 · Input limits

1. Read the current Zod 4 docs (string limits, error formatting) — do not use memory.
2. Add max lengths on every free-text field (description, reason, answer) and on any upload size. Pick the numbers (e.g. description ≤ 2 000 chars) and log them in `docs/DECISIONS.md`.
- **Verify:** `curl` a 10 001-char description to `POST /api/claims` (signed in) → `400` with a plain message; the app does not crash.

### T2 · P2 · 2:05–2:25 · 403 and 409 path tests

1. Read the current Next.js route-handler testing guidance and Playwright API-request docs — do not use memory. Choose: call handlers from Vitest, or Playwright `request` against the dev server (whichever works with how the session cookie is read).
2. Cases: claimant approves → 403 · claimant reads another's claim → 403 · non-assignee officer acts → 403 · Submitted → Approved → 409 · Approved → anything → 409 · answer when not Info Requested → 409 · no session → refused (pick 401 or 403, log it).
- **Verify:** the new tests run in `npm test` (or `npx playwright test`) and pass; the count is written in the ledger.

### T3 · P3 · 2:00–2:20 · Responsive at 390 / 768 / 1440 px

1. Read the current Playwright docs on viewports — do not use memory.
2. `e2e/responsive.spec.ts`: for `/`, `/claim/new`, a tracker, `/officer` at widths 390, 768, 1440 assert `document.documentElement.scrollWidth <= window.innerWidth`. Then look at each in Chrome DevTools device toolbar.
3. Claimant flow mobile-first; officer queue desktop-first but readable at 768. Contrast ≥ 4.5:1, ≥ 7:1 in Big text (`§7`).
- **Verify:** `npx playwright test e2e/responsive.spec.ts` passes; any screen fixed by hand is listed in the ledger.

### T4 · P3 · 2:15–2:30 · Empty and loading states

- Empty queue, claimant with no claims, dashboard with nothing overdue, plan loading (Nyu "thinking"), API error message.
- **Verify:** reach each state in the app (DevTools network throttling for loading); note any state you could not reach rather than claiming it.

### T5 · P4 (+ P1 review) · 2:00–2:30 · Docs from reality

- `README.md`: problem chosen, description, features (only what runs), how to run, demo accounts, GenUI modes, known limitations (incl. cuts and replay-fixture status), credits (earlier-project patterns, practice-repo ideas D-16, libraries + licences), "built today" statement + prep-kit disclosure (D-14).
- `docs/EIGHT-QUESTIONS.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` (every ASSUMED rule), `docs/TESTING.md` with test counts copied from real `npm test` output. Slides in `pitch/slides.md` ready **by 2:30**.
- **Verify:** every `git grep -n "ASSUMED:" -- src` hit has a matching line in `docs/DECISIONS.md` · `grep -niE "todo|tbd" README.md docs/*.md pitch/slides.md` shows only intentional blanks · each README feature checked against the running app.

### T6 · all · 2:30 · FREEZE

- No new features. Only fixes for broken demo steps, each reviewed by a second teammate. Push and note the time in `TASKS.md`.
- **Verify:** `git status` clean · `gh run list --limit 1` → `completed` `success`.

### T7 · P1 · 2:30–2:40 · Backup demo video

- Check which screen recorder the demo laptop has **before 2:30**; record a 30 s test clip. Then record the `§11` demo steps in `GENUI_MODE=preset`. Keep the file out of git unless the hand-in asks for it.
- **Verify:** the file plays start to end on a second device; its path is written in `TASKS.md`.

### T8 · P4 · 2:35–2:50 · Fresh-clone check (second laptop)

```bash
cd "$(mktemp -d)" && git clone https://github.com/Azimlearning/tenang-claims.git && cd tenang-claims && npm ci && npm run dev
```
- **Verify:** no `.env.local` needed · the sign-in page loads · the officer queue shows seeded claims · badge "Preset" · write any warnings printed (e.g. the A-05 session-secret warning) in the ledger.

### T9 · P4 · 2:40–2:50 · Secret, branding and personal-data search before the final push

```bash
git grep -nE "sk-or-v1-[A-Za-z0-9]{20,}|sk-ant-[A-Za-z0-9_-]{20,}"                 # expect: nothing
git log -p --all | grep -nE "sk-or-v1-[A-Za-z0-9]{20,}|sk-ant-[A-Za-z0-9_-]{20,}"  # expect: nothing (history too)
git ls-files | grep -iE "(^|/)\.env"                                                # expect: .env.example only
git ls-files | grep -iE "\.(db|sqlite)$"                                            # expect: nothing
git grep -niE "<<organiser name>>|<<sponsor name>>|<<real insurer names>>"          # type real names in the terminal; expect: nothing
git ls-files | grep -iE "\.(png|jpe?g|gif|svg|webp|ico)$"                           # open each: no logos
git grep -nE "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}" -- . ':!package-lock.json'  # expect: fictional / noreply only
git grep -nE "[0-9]{6}-[0-9]{2}-[0-9]{4}"                                           # IC-number shape; expect: nothing
git grep -nE "(\+?60|0)1[0-9][- ]?[0-9]{3,4}[- ]?[0-9]{4}"                          # MY mobile shape; expect: synthetic only
```
- **Verify:** every command gives its expected result. Any real hit → stop, remove it, and if it was a key, revoke the key (removing it from history is not enough).

### T10 · P4 · 2:45–2:50 · AI-usage check (`§8`, `§9`)

```bash
git ls-files "src/*.ts" "src/*.tsx" | xargs grep -L "AI-USAGE:"   # expect: nothing
git grep -n "HUMAN-OVERRIDE" -- src                                 # each cites a journal id that exists in AI_JOURNAL.md
git shortlog -sn HEAD                                               # expect: every teammate listed
```
- **Verify:** as commented. `AI_JOURNAL.md` has ≥ 1 real override; "Why" lines are the teammate's words or still `—` — never written for them.

### T11 · all · 2:30–2:55 · Two rehearsals

- 5 minutes each, real app, pitch order per `§11`; then 5 minutes of questions from `docs/EIGHT-QUESTIONS.md`. Rehearsal 2 with Wi-Fi off and `GENUI_MODE=preset`.
- **Verify:** both times written in `TASKS.md`; anything that broke is fixed (freeze rules) or moved out of the demo.

### T12 · P4 · 2:50–3:00 · `§12` checklist + final push

- Walk `docs/BRIEF.md §12` line by line (and `docs/guides/checklist.md`); tick a line only with evidence (command output, ledger row, file path).
- **Verify:** `git status` clean · `git push` done · `gh run list --limit 1` → `success` · hand-in submitted before 3:00 and the time written in `TASKS.md`.

---

## Wrap-up (do not skip)

- [ ] `TASKS.md` — phase table and clock updated, verification ledger updated with what was actually run
- [ ] `docs/CHANGELOG.md` — session entry added
- [ ] `docs/DECISIONS.md` — input limits, 401/403 choice, every cut, any resolved `ASSUMED:`
- [ ] This doc updated to match what actually happened
- [ ] `AI_JOURNAL.md` entry for every meaningful AI ask this phase (Why left as — for the teammate)
- [ ] AI-USAGE header on every new source file (`docs/BRIEF.md §8`)
- [ ] After the event: peer feedback via the QR code (`§12`)
