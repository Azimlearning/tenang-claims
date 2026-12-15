---
marp: true
paginate: true
title: Tenang — calm claims
---

<!-- DRAFT written 2026-12-15 before the event. Timings: docs/BRIEF.md §11. 5 min pitch + 5 min questions.
     Fill every <<…>> from real results. Never invent a statistic, a test count or an override. -->

# Tenang

### A claim that adapts to you. The facts stay pinned.

Problem A · Claims Express
<<team names>>

<!-- Ten seconds. "We're <<team>>. This is Tenang. Tenang means calm." -->

---

## 0:00 — "We'll email you." Then silence.

- Pakcik Ahmad's car is hit in a car park. He calls. "We'll email you." A week of nothing.
- Officers work from a shared inbox and a spreadsheet. Nobody sees what is urgent or stuck.
- <<one checked statistic from docs/research.md — ✅ rows only>>
- Hard deadlines catch people out: police report, knock-for-knock notice to keep the NCD. *(rules shown in the app are ASSUMED / illustrative)*

**Question:** how do we make a claim feel calm, without letting anything bend the facts?

<!-- Situation, complication, question. 45 seconds. Say the statistic only if it is ticked in docs/research.md. If none is verified, drop that line. -->

---

## 0:45 — Live demo (1/2): same accident, two people

1. **Pakcik Ahmad**: big text, one step at a time, show me pictures. Nyu guides him. Tow-truck warning shows.
2. **Aina**: English, "in a hurry". Compact form. Side by side.
3. **Rogue AI on**: it tries "3 days" for the police report and "RM 50,000". **Blocked by guard.**

<!-- Show /demo/compare. Point at the pinned deadline: same on both screens. Toggle the rogue fixture. Read the red chip aloud. Say: "Needs are chosen, never guessed from age." -->

---

## Live demo (2/2): officer and back

4. **Officer Mei Ling**: urgent claim on top, with its reasons. Take it on. Request info.
5. **Pakcik's tracker**: "Waiting on: You", with a countdown. He answers.
6. **Mei Ling approves** with a reason. Nyu celebrates. History shows every step.

<!-- Keep moving. If anything stalls, switch to the backup video (last slide). Demo runs on GENUI_MODE=preset: no network. -->

---

## 3:15 — How it works

- **Pure core**: status, urgency, deadlines, holder, money, pins. No React, no AI, no I/O.
- **Transition table** is the only way a status changes. Illegal jump → 409.
- **One transaction** per change: claim row + history row together.
- **SLOTS + PINS**: the model picks layout from a vetted catalog. Code pins the facts. The number guard blocks invented numbers.
- **Three GenUI modes**: preset (demo) · replay · live (Nemotron free → Claude Haiku → preset).
- **AI helps the officer, never decides**: a triage hint and a drafted message. Urgency stays rule-based.

<!-- Must mention: where AI is used and where plain code is used instead. AI chooses layout and tone, drafts a message and suggests a triage hint. Plain code decides status, urgency, deadlines, money. -->

---

## Stack, tests, security

| | |
|---|---|
| Stack | Next.js 16 + TypeScript · Zod 4 · node:sqlite · Tailwind (plain primitives) |
| Tests | <<Vitest count>> unit · <<Playwright count>> end-to-end — all green at <<HH:MM>> |
| Proofs | persona-invariance · number guard · plan validation · prompt injection |
| Security | role + ownership checks in every route (403) · HMAC cookie · Zod on all input · keys only in .env.local |

**When the AI is wrong:** bad JSON → next model → preset. Wrong facts → overwritten by pins. Invented numbers → blocked. The urgency score never comes from AI.

<!-- Must mention: what happens when AI is wrong, and how we verified it. Read the real test counts from the 2:30 run. Honest limit: demo sign-in, local only. -->

---

## 4:15 — Who did what

| Lane | Who | Built |
|---|---|---|
| P1 lead, GenUI | <<name>> | <<what>> |
| P2 backend | <<name>> | <<what>> |
| P3 frontend | <<name>> | <<what>> |
| P4 QA, docs, pitch | <<name>> | <<what>> |

**One time we overrode the AI** — journal <<J-id>>:
<<asked>> → <<AI gave>> → <<what we did>>. Why: <<teammate's own words>>

<!-- Must mention: who did what. Read a REAL AI_JOURNAL.md entry. If there is no real override, say so; never make one up. Close: "Tenang: calm for the claimant, speed for the officer, facts nobody can bend." -->

---

## The eight questions

| # | Question | Our answer in one line |
|---|---|---|
| 1 | Team operation | Four lanes, folder ownership, commits under own names |
| 2 | Work tracking | TASKS.md clock + gates · AI_JOURNAL · CHANGELOG |
| 3 | Architecture | Pure core, transition table, one transaction, SLOTS + PINS |
| 4 | Stack | Next.js + TS, Zod 4, node:sqlite, free model behind a switch |
| 5 | Responsive | 390 / 768 / 1440 px · ≥ 4.5:1 contrast, 7:1 in Big text |
| 6 | Quality | CI lint + typecheck + test · AI-USAGE headers · explainable lines |
| 7 | Tests | <<count>> tests · 403 + 409 + injection covered |
| 8 | Security | Server-side guards · HMAC cookie · Zod · secrets hook · fake data |

Full answers: `docs/EIGHT-QUESTIONS.md`

<!-- For the question round. Confirm each line against what was built before 2:30; delete anything we did not do. -->

---

## Questions we expect

- How would you measure that it works? → <<answer>>
- What did the AI write, and what did you check or change? → AI_JOURNAL.md, AI-USAGE headers
- How do you handle sensitive data? → fake data only, keys never logged, local run
- What next, with one more week? → <<answer>>

<!-- Prep only. Likely judge questions carried over from the practice repo's pitch notes (ideas only). -->

---

## Backup

- Recorded demo video: <<file path>>
- Run locally with **GENUI_MODE=preset** — no network, no keys needed
- `npm ci && npm run dev`

<!-- If Wi-Fi, the model or the laptop fails: play the video, keep talking over it. Preset mode is the default anyway. -->
