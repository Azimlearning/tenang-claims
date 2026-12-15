# P5 execution: property cover

Follows `docs/plans/2026-12-15-p5-property-cover.md`. Steps in order:

1. Types: line, kinds per line, labels, `Claim.line`, `Claim.address`. ✅ (see CHANGELOG)
2. Store: schema columns, migration, line-aware duplicate check, `createClaim` input, row mapping, seed.
3. Pins: report pins per line; track pins per claim line; property documents.
4. GenUI: field ids (`address`), wizard order per line, CompactForm order, form context (`line`), field controls, plan route reads `line`.
5. API: `POST /api/claims` body with `line`, superRefine for kind and plate or address.
6. Pages: `/claim/new` chooser and `?line=` handling; claim and officer views show address or plate.
7. AI: triage prompt and mock, draft wording per line.
8. Tests: new and updated unit tests.
9. Verification: typecheck, lint, test; record real results in CHANGELOG.
10. Docs: D-29 + PRD §7, TASKS, AI_JOURNAL J-15, README.
