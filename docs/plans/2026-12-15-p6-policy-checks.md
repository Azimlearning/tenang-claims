# P6 plan: claims checked against the claimant's own policy

Status: planned 2026-12-15 (user request: "input validation should relate back to a person's own insurance"). Decision: D-38. Assumption: A-13.

## Goal
Every claim is filed under one of the claimant's own (fictional) policies. The policy decides the line (car or home), fixes the plate or address, and sets the limits. Input that cannot be right is refused; input that may not be covered goes through with a clear warning, and the officer sees the same check. The app never decides cover and never promises a payout.

## What a policy is (fake data only, `ASSUMED` A-13)
`Policy { id, holderId, policyNo, line, plan, plate | address, startsAt, endsAt, sumInsuredSen, excessSen, addOns[] }`

Plans and what each one lists as covered (a fixed table in `src/core/policy.ts`, not any real insurer's wording):

| Plan | Line | Covered incident types | Not covered (soft flag) |
|---|---|---|---|
| `comprehensive` | car | hit_while_parked, collision, hit_and_run, theft, other | — |
| `third_party_fire_theft` | car | theft, other | own-car damage: hit_while_parked, collision, hit_and_run |
| `third_party` | car | other | own-car damage and theft |
| `houseowner` (the building) | home | house_fire, storm_tree, other; flood_water only with the `flood` add-on | break_in (contents belong to a householder plan) |
| `householder` (the contents) | home | break_in, house_fire, other; flood_water only with the `flood` add-on | storm_tree (building damage) |

Seed policies (fictional numbers, plates and addresses that match the existing seed claims):
- Ahmad: car comprehensive for BKD 2002; home houseowner for his seeded home address.
- Aina: car third-party, fire and theft for WXA 1001 (so her own-damage claims show the flag); one **expired** householder policy (shown, not selectable).
Sum insured and excess are round fictional amounts in sen.

## Rules (pure, `src/core/policy.ts`: `checkClaimAgainstPolicy(policy, input, now)` → `{ errors, flags }`)
**Errors, the claim is refused (400 / 403):**
1. The policy does not exist or is not the claimant's → 404 / 403 (`requireOwner`-style guard).
2. The incident date is before `startsAt` or after `endsAt` → "Your policy {no} was not active on that date. It runs from {start} to {end}."
3. The incident date is in the future.
4. The incident type is not of the policy's line (already in `kindsFor`).
The plate or address is **taken from the policy on the server**. A different value from the client or from "Tell your story" is ignored.

**Flags, the claim goes through and is marked "May not be covered, an officer decides":**
- `not_in_plan`: the incident type is in the "not covered" column for this plan.
- `needs_add_on`: flood_water without the `flood` add-on.
- `over_sum_insured`: the claimant's estimate is above the sum insured.
- `expiring_soon` (info only): the policy ends within 30 days of the report.

Wording for every error and flag lives in `src/i18n/en.ts` (pinned). Amounts are formatted by code from sen. No model output ever states a limit, an excess or cover.

## Scope
- `core/policy.ts` (new, pure) + `core/policy.test.ts`. `core/types.ts`: `Policy`, `PLANS`, `Claim.policyId`.
- `db/store.ts`: `policies` table; `listPolicies(userId)`, `getPolicy(id)`; `claims.policy_id` column (migrated); `createClaim` takes `policyId` and copies plate/address from the policy; old claims backfilled once by claimant + plate/address. `db/seed.ts`: seed policies and link seed claims.
- `api/claims` POST: `policyId` required; `line` derived from the policy (a `line` that disagrees → 400); runs the check; errors → 400 with the field (`incidentAt`, `what`, `policyId`); flags returned with the claim.
- `/claim/new`: the cover chooser becomes **"Which policy is this about?"**: one card per policy (plan, plate or address, period, pinned excess); expired ones greyed with "Ended on …". `?policy=ID` starts the form; the plate/address field is shown read-only from the policy.
- Report form: a live "Your policy" note under the type and estimate fields, computed by the same pure function in the browser (warning card for flags, inline error for a date outside the period). Server re-checks everything.
- Claimant tracker: a small "Your policy" card (plan, period, excess, sum insured from code) + any flag.
- Officer and manager claim view: a **Policy check** card (plan, period, sum insured, excess, add-ons, each flag). AI review (`src/ai/review.ts`): the code checklist gains the policy items; code cap: "approve" becomes "escalate" when a cover flag exists.
- e2e happy path: picks Ahmad's car policy instead of "Vehicle".
- Docs: D-38 + PRD §7 row, A-13, CHANGELOG, TASKS, AI_JOURNAL J-24, README, SECURITY (claim under someone else's policy → 403).

## Out of scope
- Real policy wording, premiums, no-claim discount, payout maths. `legal.noPromise` still applies.
- Policy management screens (no buying, renewing or editing policies).
- Changing the urgency score.

## Risks
- Coverage tables look like legal rules. They are fictional demo data, marked ASSUMED (A-13), and the flags only warn; an officer decides.
- Existing databases: claims made before P6 get `policy_id` by backfill; a claim with no matching policy keeps `policy_id = NULL` and shows "No policy linked".
- The report form already depends on `line`; the policy now sets it, so `?line=` links keep working only by redirecting to the chooser.

## Verification plan
`npx tsc --noEmit`, `npx vitest run` once at the end. One live check on `next dev`: Ahmad files under his car policy (201); a date before the policy start (400); Aina's collision under third-party (201 with `not_in_plan`); someone else's policy id (403).
