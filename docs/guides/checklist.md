# Pre-ship checklist — Tenang

> Run the relevant items before a push, a phase gate or the hand-in. Read the whole list; that is where the forgotten thing shows up.

---

## Every change

- [ ] **It was run.** Not "it compiles". Name the command and the result.
- [ ] `npm run build`: builds
- [ ] `npm run typecheck`: clean
- [ ] `npm run lint`: clean
- [ ] `npm run test`: passes (39 state-machine tests are the baseline, 2026-12-15)
- [ ] `npm run test:e2e`: passes, with the dev server running (once the e2e test exists)
- [ ] **No secrets staged.** No `.env*` other than `.env.example`; no key literal in the diff
- [ ] **Changelog entry** in `docs/CHANGELOG.md`, with an honest **Verified** line
- [ ] **`TASKS.md` matches reality.** Status never rounds up; the verification ledger has a row for what was run
- [ ] **Docs match the code.** If the work diverged from its execution doc, edit that doc

---

## New environment variable

- [ ] Row in `docs/guides/env_setup.md`
- [ ] Name in `.env.example` with a blank value
- [ ] Missing value fails safe (preset or a generated default), never a crash

---

## New decision

- [ ] ADR in `docs/DECISIONS.md` (Decision, Why, Trade-offs / rejected)
- [ ] Same id in `docs/PRD.md` §7
- [ ] Any `ASSUMED:` it resolves is removed from the assumptions table

---

## AI-written code

- [ ] File has the `AI-USAGE` header (`docs/BRIEF.md §8`)
- [ ] Journal entry in `AI_JOURNAL.md`; any override has the teammate's own reason
- [ ] Every line can be explained by a teammate
- [ ] Model text goes through `numberGuard`; the status changes only through `store.changeStatus`

---

## Before hand-in

- [ ] Fresh clone: `npm ci && npm run dev` works with no `.env.local`
- [ ] Responsive check at 390, 768 and 1440 px (`docs/BRIEF.md §7`)
- [ ] Search for organiser, sponsor or insurer names and logos: none
- [ ] Fake data only
- [ ] `docs/BRIEF.md §12` checklist ticked against what was actually built
