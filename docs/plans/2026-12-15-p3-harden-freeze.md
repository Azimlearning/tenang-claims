# Plan — P3 Harden, freeze & hand-in (2:00–3:00)

> Phase P3 of `docs/PRD.md §6`. Execution doc: `docs/execution/2026-12-15-p3-harden-freeze.md`.
> A plan says **what and why**. The execution doc says **how and in what order**. Keep them separate — when they merge, both stop being read.

## Why this exists

A demo that crashes on stage, a repo that won't start from a clean clone, or a leaked key loses more points than any feature wins. All six deliverables are required (`docs/BRIEF.md §3`) and the hand-in checklist is `§12`. This phase turns "it works on my laptop" into "it works, it's documented, and we can say why".

## What's already covered (no work needed)

- Doc skeletons from the prep kit: README, ARCHITECTURE, DECISIONS, TESTING, SECURITY, EIGHT-QUESTIONS, slides outline. P3 fills them with what was actually built — it does not start them.
- Guards, 409 logic and most tests exist from P1/P2. P3 adds the missing negative paths and limits.
- The secret hook (D-18) has guarded every Claude Code write since the kit was copied in.

## Scope

**In:**
- 2:00–2:30 harden: input limits (Zod max lengths, upload size if uploads exist); 403/409 route tests; responsive checks at 390 / 768 / 1440 px; empty and loading states; mobile polish.
- 2:00–2:30 docs: README, EIGHT-QUESTIONS, ARCHITECTURE, DECISIONS updated from reality; slides ready **by 2:30** (`§3`).
- **2:30 FREEZE**: no new features. Backup demo video. Two timed rehearsals.
- 2:30–3:00: fresh-clone check; secret / branding / personal-data search; AI-USAGE header check; `§12` checklist; final push.

**Out (and why):**
- New features of any size after 2:30 — the freeze is a hard rule (`§10`).
- Public hosting / deploy — the brief asks for a local run (D-13).
- Bug fixes that touch `core/` after 2:45 — too risky without a full test run; note them as known limitations instead.

## Approach

Two tracks until 2:30: P2 + P3 harden the app while P4 (with P1 reviewing) brings the docs in line with what exists — test counts and features are copied from real command output, never from plans. At 2:30 everyone stops building; P1 records the video while P4 runs the fresh-clone check on a second laptop. Rehearsals use the real app in preset mode with Wi-Fi off once.

## Risks & unknowns

| Risk / unknown | Confidence | Mitigation |
|---|---|---|
| Fresh clone fails (missing seed, needs `.env.local`, Node built-in differences) | Unknown until tried | Fresh-clone check on a second laptop by 2:45, not 2:58 |
| Docs claim features that were cut | Medium risk | Every README feature line is checked against the running app; cuts listed under known limitations |
| Secret or real-looking data committed earlier in history | Low (hook + `.gitignore`), unverified | Search tracked files **and** history before the final push |
| Screen recorder on the demo laptop unknown | Unknown | Check which recorder is installed before 2:30; record a 30 s test clip first |
| Rehearsal runs over 5 min | Medium | Cut talk, not demo steps; pitch order per `§11` |
| Organiser/sponsor names to search for not yet known | Known gap | Write them into the grep at the event (`<<…>>` placeholders) |

## Definition of done

This phase is done when every line below is true and has been *observed*, not assumed:

- [ ] A body over the limit returns 400; claimant-approve returns 403; illegal jump returns 409 — each covered by a passing test.
- [ ] Claimant flow usable at 390 px; officer queue readable at 768 px; both fine at 1440 px.
- [ ] A fresh clone on a second machine runs `npm ci && npm run dev` with no `.env.local` and shows seeded data.
- [ ] Secret, branding and personal-data searches return only the expected hits (listed in the execution doc).
- [ ] Every `src/` source file has an AI-USAGE header; `AI_JOURNAL.md` has at least one real override with the teammate's own reason.
- [ ] Backup video file exists and plays; two rehearsals done, times written in `TASKS.md`.
- [ ] Every `§12` line ticked with evidence; `git shortlog -sn` shows every teammate; pushed before 3:00.
