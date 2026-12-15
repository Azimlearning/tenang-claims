# Preflight: Tenang session start

> Read this at the start of every session, before touching code.
> One page, six questions, then build. CLAUDE.md is the reference. This is the gate.

---

## 1. Where are we?

Open `TASKS.md`. Find the current phase and the one next action.
If TASKS and the code disagree, **that is the session's first task**, not the thing you were about to do.

---

## 2. Which module am I touching?

| Module | Path | Rule |
|---|---|---|
| Core | `src/core` | Pure. No React, no AI, no I/O. |
| Store | `src/db` | `store.changeStatus` is the only status writer. One transaction per change. |
| Auth | `src/auth` | Guard in every route handler. |
| GenUI | `src/genui` | Plans are data. Pins merged over model output. `numberGuard` on all text. |
| AI | `src/ai` | Never throws. Falls back to templates or the preset. |
| Server | `src/server` | HTTP helpers: `apiHandler`, `parseBody` (Zod), `json`, `apiError`. |
| i18n | `src/i18n` | Pinned English text in `en.ts` only. |
| App | `src/app` | Thin pages and `api/` routes. |
| Components | `src/components` | UI only. Primitives in `ui/primitives.tsx`. |

If the change crosses two modules, check that the dependency still points down: core never imports from the others.

---

## 3. Does a plan exist for what I'm about to build?

Non-trivial feature → a plan doc in `docs/plans/` **and** an execution doc in `docs/execution/`.
If neither exists, write them first (`/plan-feature`). If one exists but reality has moved, update it before building on it.

---

## 4. Has this already been decided?

Skim `docs/DECISIONS.md` before re-opening an architectural choice. If your plan contradicts an ADR, you need a new ADR that says why, not a silent reversal.

Check the `ASSUMED:` list in that file. If today's work depends on one of them, **confirm it before you build**.

---

## 5. Did I change a status, a pinned fact, or model-facing text?

- Status changes only through `store.changeStatus` plus the transition table test (`src/core/status.test.ts`).
- Pinned text only in `src/i18n/en.ts`.
- Every model text goes through `numberGuard`.
- A new source file has the `AI-USAGE` header and a journal entry in `AI_JOURNAL.md`.

If any answer is "no" or "not sure", stop and fix it first.

---

## 6. Will I close the session properly?

`/session-end`: changelog entry, TASKS phase table, verification ledger, any new ADR.
The changelog entry is mandatory after any session that changed code, made a decision or modified a plan. Even a one-line fix gets a one-line entry.

---

## Quick links

| Doc | Purpose |
|---|---|
| `TASKS.md` | Where the build actually is |
| `CLAUDE.md` | Operating brief: rules, constraints, stack |
| `docs/PRD.md` | Scope, architecture, roadmap, decision log |
| `docs/DECISIONS.md` | Settled calls. Read before re-debating |
| `docs/guides/env_setup.md` | Every env var and where to get it |
| `docs/guides/checklist.md` | Pre-ship checklist |
| `docs/plans/` · `docs/execution/` | What and why · how, in what order |
