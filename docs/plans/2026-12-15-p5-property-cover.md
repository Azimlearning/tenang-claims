# P5 plan: property cover (home incidents) beside vehicle cover

Status: planned 2026-12-15, approved by the team in chat the same day. Decision: D-29.

## Goal
A claimant can report either a **car accident** (the existing flow, unchanged) or a **home incident**: break-in or theft at home, house fire, flood or water damage, storm or fallen tree, or something else. Officers see both in one queue.

## Decisions taken (from the team's answers)
1. The first step asks which kind of claim it is (`/claim/new` shows two choices; `?line=vehicle` or `?line=property`).
2. Property incident types: `break_in`, `house_fire`, `flood_water`, `storm_tree`, plus the shared `other`.
3. For property, the **property address** replaces the number plate. The duplicate flag matches the address and the incident day (Malaysia time) instead of the plate.

## Scope
- `core/types.ts`: `Line`, `kindsFor(line)`, property incident kinds and labels, `Claim.line` and `Claim.address`.
- `db/store.ts`: `line` and `address` columns (migrated for old databases), duplicate check by line, `createClaim` takes both. Property claims store `drivable = true` (not asked) and never raise a car-only flag.
- `db/seed.ts`: two property claims, fictional addresses.
- `core/pins.ts`: property claims have no tow warning, no knock-for-knock deadline and no police deadline (the 24-hour rule is car-only). They keep the reply deadline. Required documents are per line.
- `genui/plan.ts`, `genui/formBlock.ts`, `components/genui/*`: report pins per line (required fields, applicable fields, rules, photo angles, tow warning only for cars). The form shows the line's incident types and its address or plate field.
- `api/claims`: body takes `line`; `what` must belong to the line; plate needed for a car, address for a home.
- `ai/triage.ts`, `ai/draft.ts`: line-aware wording (no "other vehicle's plate" for a home claim). Mock triage marks fire and break-in as high, like the live prompt.
- Pages and officer views: show the address for home claims, the plate for car claims; duplicate notes say "plate or address".
- `i18n/en.ts`: property rules and documents. **Pinned text marked PENDING REVIEW.** Nobody on the team has approved these words yet.
- Tests: `core/types.test.ts` (new), `db/store.test.ts` (property cases), `genui/plan-validation.test.ts` (per-line pins).
- Docs: D-29 (ADR) and PRD §7 row, CHANGELOG, TASKS, AI_JOURNAL J-15, README.

## Out of scope
- Live status-change rules for property (the same transition table applies).
- A real policy number, real addresses or real insurer names (fake data only).
- Any property payout or cover logic. Nothing confirms cover (`legal.noPromise` still applies).

## Risks
- Property rules text is legal-style wording. It stays PENDING REVIEW until a teammate approves it.
- `fire` is a car keyword in `core/keywords.ts`. For property claims the drivable flag is forced to true, so the keyword does not affect them.
- The e2e happy path clicks through the car flow. It now goes through the chooser (updated).

## Verification plan
`npm run typecheck`, `npm run lint`, `npm run test` (all must pass). Playwright e2e is not run in the sandbox (browser download blocked). Build fails in the sandbox only on the Google Fonts fetch, as before.
