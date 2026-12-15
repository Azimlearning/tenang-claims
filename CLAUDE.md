# CLAUDE.md — Tenang operating brief

@AGENTS.md

## What Tenang is
Tenang ("calm") is a local web app for Problem A, Claims Express. A claimant reports a motor accident and follows it like a parcel. A claims officer works an urgency-sorted queue. The claimant's screens adapt to stated needs (big text, one step at a time, show pictures, in a hurry). Statuses, deadlines, money and legal text are pinned in code: the AI never decides facts. English only (D-21).

## Read order
1. `TASKS.md` — where we are, current phase, next action
2. `docs/PRD.md` — scope, roadmap, decision log (D-xx)
3. `docs/DECISIONS.md` — why, ADRs, open ASSUMED rules
4. `docs/plans/` then `docs/execution/` — what to build, in what order

## Mandatory rules
- **Changelog after every session** that changed code, a decision or a plan: `docs/CHANGELOG.md`. The Verified line names a real command and its result.
- **Plan before build.** A non-trivial feature gets a plan in `docs/plans/` and an execution doc in `docs/execution/` first.
- **ADR for every real decision** in `docs/DECISIONS.md`, with the same id in `docs/PRD.md` §7.
- **Keep docs current.** Update `TASKS.md`, the docs and `README.md` when behaviour changes. Status never rounds up.
- **AI-USAGE header** at the top of every source file, plus an `AI_JOURNAL.md` entry (brief §8, §9).
- **Never invent an override or a teammate's reason.** Write `Why (in our words): —` until a teammate writes it.
- **Fake data only. No branding** (no organiser, sponsor or insurer names or logos).
- **Secrets only in `.env.local`.** Never in code, docs, logs or chat.

## Hard constraints
- `src/core` is pure: no React, no AI, no I/O. Time comes from `store.clock().now()`, never `new Date()`.
- Status changes only through `store.changeStatus` and the transition table in `src/core/status.ts`. Illegal jump → 409.
- Pinned facts (statuses, deadlines, money, legal text) come from code. Pins are never taken from AI output.
- `numberGuard` runs on every model-written text.
- Every route handler: `apiHandler` + guard (`requireRole` / `requireOwnerOrOfficer`) + Zod parse.
- Claim description is untrusted data: pass it inside a delimited block only.
- Pinned text lives in `src/i18n/en.ts` only.

## Stack
Next.js 16.5.1 App Router, React 19.3, TypeScript, Tailwind CSS 4 (plain primitives, no shadcn, D-22), Zod 4, `node:sqlite` (D-02), Vitest 5, Playwright 1.66, `openai` SDK (OpenRouter), `@anthropic-ai/sdk`.
- `cacheComponents` is OFF (D-20). Do not add `"use cache"`.
- **Before any Next.js API, read `node_modules/next/dist/docs/`.** This Next.js has breaking changes from your training data.
- Libraries: read their installed types or Context7. Never code an API from memory.

## Commands
| Task | Command |
|---|---|
| Run locally | `npm run dev` (open http://localhost:3000) |
| Unit tests | `npm run test` (`npx vitest run`) |
| Types | `npm run typecheck` |
| Lint | `npm run lint` |
| E2E | `npm run test:e2e` (dev server must run) |
| Build | `npm run build` |
| Clean install | `npm ci` |

## Language
English only. No Bahasa Malaysia copy, no language toggle (D-21).

## Module map (src)
`core` pure rules · `db` store, seed · `auth` session, guard · `genui` plans, pins, guard, presets, replay · `ai` triage and draft (never throw) · `server` HTTP helpers · `i18n` pinned text · `app` pages and `api/` · `components` UI.
