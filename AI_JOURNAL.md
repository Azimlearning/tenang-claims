# AI journal — Tenang

> Every meaningful AI ask: what we asked, what the AI gave, what the team decided and why. Format: `docs/BRIEF.md §9`.
> **Rule:** the "Why (in our words)" line is written by a teammate, in their own words. Until then it stays `—`. An AI must never write a reason for the team, and nothing is an override unless the team says so.
> Asked lines marked *(paraphrase)* summarise the session; the exact prompt is not kept here.

---

## J-00 · — · PE (prep)
Asked: `/newproject`: scaffold the docs system for the hackathon brief *(paraphrase)*
AI gave: docs tree (PRD, DECISIONS, SOURCES, ARCHITECTURE, TESTING, SECURITY, EIGHT-QUESTIONS), TASKS.md with the clock, plan and execution docs, README and pitch drafts
Decision: —
Why (in our words): —
Commit: —

## J-01 · — · PE (prep)
Asked: which Nemotron `:free` model id supports structured output *(paraphrase)*
AI gave: resolved the id from the OpenRouter models API: `nvidia/nemotron-3.5-super-vl:free`, the only free Nemotron listing `response_format` and `structured_outputs`
Decision: ACCEPTED by team in interview
Why (in our words): —
Commit: —

## J-02 · — · P0
Asked: set up the Next.js 16.5.1 app with create-next-app *(paraphrase)*
AI gave: found that create-next-app enabled `cacheComponents` by default, which forbids the `runtime` export and needs Suspense around every cookie and DB read; proposed turning it off (D-20)
Decision: —
Why (in our words): —
Commit: —

## J-03 · — · P1
Asked: write the core claim state machine and its tests *(paraphrase)*
AI gave: transition table and checks in `src/core/status.ts`, with table tests. `npx vitest run` on 2026-12-15: 39 passed
Decision: —
Why (in our words): —
Commit: —

## J-04 · — · PE (interview and brief)
Asked: — (team decision, not an AI ask). Brief §2 and §6 ask for Bahasa Malaysia copy.
AI gave: the plan carried `en.ts` and `ms.ts`, a BM persona and a BM copy task (see `docs/execution/2026-12-15-p0-skeleton.md` T13)
Decision: OVERRODE (team): Bahasa Malaysia dropped. English only, no `ms.ts`, no language toggle (D-21)
Why (in our words): —
Commit: —

## J-05 · — · P1
Asked: build the GenUI plan layer: SLOTS + PINS, number guard, presets *(paraphrase)*
AI gave: `src/genui/plan.ts` (catalog ids, slot schemas, mergePins, numberGuard), `presets.ts`, `source.ts` (modes preset, replay, live, rogue)
Decision: —
Why (in our words): —
Commit: —

## J-06 · — · P1
Asked: build the store and demo sign-in *(paraphrase)*
AI gave: `src/db/store.ts` (`changeStatus` writes claim and history in one transaction, offset clock), `src/db/seed.ts`, `src/auth/session.ts` (HMAC cookie), `src/auth/guard.ts`
Decision: —
Why (in our words): —
Commit: —

## J-07 · — · P1
Asked: the AI triage hint and the AI-drafted message *(paraphrase)*
AI gave: stubs in `src/ai/triage.ts` and `src/ai/draft.ts` that never throw, with template fallbacks; `src/ai/providers.ts` for the OpenRouter and Anthropic hops
Decision: —
Why (in our words): —
Commit: —

## J-08 · — · P1
Asked: Calm Sea theme tokens and the UI component setup *(paraphrase)*
AI gave: theme tokens in `src/app/globals.css` and plain Tailwind primitives in `src/components/ui/primitives.tsx`
Decision: — (team changed course: shadcn/ui dropped for these primitives, D-22)
Why (in our words): —
Commit: —

## J-09 · — · PE (interview)
Asked: which subagents to add to `.claude/agents/`
AI gave: recommended `doc-keeper` and `test-runner`
Decision: OVERRODE (team): `doc-keeper` only
Why (in our words): —
Commit: —

## J-10 · — · PE (interview)
Asked: which guards to add
AI gave: recommended the secret hook and an AI-USAGE header hook
Decision: OVERRODE (team): AI-USAGE header hook declined. Secret hook kept (D-18). The i18n parity test that was also chosen is dropped with English only (D-21).
Why (in our words): —
Commit: —

## J-11 · — · P4
Asked: add a password sign-in page and a cryptographic hash on every transaction and every login
AI gave: scrypt password hashes from node:crypto (no new dependency); a per-claim HMAC chain on history rows and one global HMAC chain on login attempts; a sign-in form replacing the picker; a chain verdict in the claim API
Decision: team agreed both features on 2026-12-15, to be committed on main. Picker removed (D-23). Hash key stored in the database unless HISTORY_HMAC_KEY is set; limitation recorded (D-24)
Why (in our words): —
Commit: —

## J-12 · — · P1
Asked: add a manager role: team dashboard, reassign claims, escalation list; no approve/reject *(paraphrase)*
AI gave: `manager` role, `/manager` page, `store.reassign` with reason, `POST /api/manager/reassign`, seed user Manager Farah (D-26)
Decision: —
Why (in our words): —
Commit: —

## J-13 · — · P1
Asked: light theme toggle (default light); show urgency to the claimant too, including the AI's suggestion *(paraphrase)*
AI gave: cookie-based theme toggle (D-27); `UrgencyCard` and `UrgencyPreview` using one shared priority band (D-25)
Decision: —
Why (in our words): —
Commit: —

## J-14 · — · P1
Asked: make the generative UI more expressive, the demo's wow factor *(paraphrase)*
AI gave: lock badges on pinned values, card density per stated need, "Adapt this screen" with live redesign, "Why this layout?" panel, 4-column compare slide with a Rogue AI column; live layouts by default and the mode switch hidden from claimants (D-28)
Decision: —
Why (in our words): —
Commit: —

## J-15 · — · Notifications (Afif2473)
Asked: build "Notifications when the status changes", using Mailtrap because everything runs locally *(paraphrase)*
AI gave: an outbox table, pinned email copy, SMTP sending after the response with a console fallback, hooks in three routes, 22 tests (D-29)
Decision: Mailtrap was the teammate's choice; the plan was approved before coding
Why (in our words): —
Commit: 15d9d43
## J-16 · — · P5
Asked: add home (property) cover beside car cover: break-in, house fire and similar, following the car flow (team, chat, 2026-12-15) *(paraphrase)*
AI gave: claim `line`, home incident types, address instead of plate, home rules and documents marked PENDING REVIEW, D-30 (ADR)
Decision: cover choice first; four home types plus "other"; address replaces plate; no car deadlines on home claims
Why (in our words): —
Commit: —

## J-17 · — · P6
Asked: "Buy policy" page for vehicle or property with covers and a dummy total and monthly payment; policy details page; claims limited by the policy and its insured amount (team, chat, 2026-12-15) *(paraphrase)*
AI gave: pure policy rules in `src/core/policy.ts`, a `policies` table, POST `/api/policies`, the claim check in `POST /api/claims`, buy, list and detail pages, D-31 (ADR)
Decision: server computes every total; a claim needs an active policy that covers the incident and an estimate at or below its insured amount
Why (in our words): —
Commit: —

