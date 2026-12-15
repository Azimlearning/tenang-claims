# P6 execution: policy checks

Follows `docs/plans/2026-12-15-p6-policy-checks.md`. Steps in order:

1. Core: `Policy`, plans, coverage table, `checkClaimAgainstPolicy` (pure), unit tests.
2. Store: `policies` table, `policy_id` column, backfill, `listPolicies`, `getPolicy`, `createClaim` with `policyId`; seed policies.
3. Pinned text: errors, flags, policy card labels in `en.ts`.
4. API: `POST /api/claims` takes `policyId`, derives line, copies plate/address, returns flags.
5. Report flow: policy chooser on `/claim/new`, `?policy=` form, read-only plate/address, live policy note.
6. Views: claimant "Your policy" card; officer/manager "Policy check" card; AI review checklist + approve cap.
7. e2e happy path updated.
8. Verification: typecheck + unit tests once; one live check; results in CHANGELOG.
9. Docs: D-38 + PRD §7, A-13, TASKS, AI_JOURNAL J-24, README, SECURITY.
