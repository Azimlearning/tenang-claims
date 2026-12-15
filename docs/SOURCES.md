# Tenang — Sources & References

> Raw research and external dependencies. The PRD is the *decided* view; this file is the *considered* view — including things that were looked at and rejected, which is often the more useful half.
> Record a source when it's chosen, and again when it's rejected. "We already tried that and here's why it didn't fit" is the single most expensive fact to re-derive.

Last updated: 2026-12-15

---

## Founding context documents

The documents this project was scaffolded from. Kept because the PRD paraphrases them and paraphrase loses detail.

| Document | What it is | Read on |
|---|---|---|
| `docs/BRIEF.md` | The team's founding brief ("super prompt"), saved verbatim. Source of truth; other docs cite it as `docs/BRIEF.md §N` | 2026-12-15 |
| Practice repo https://github.com/Afif2473/hackathon-practice-1 | A teammate's practice project: "Claims Triage Agent", Python + FastAPI + SQLite + plain HTML/JS. Claude classifies a claim email and drafts a reply; a team lead approves, edits or rejects; every step goes to an append-only audit log with UTC timestamps. Offline mock mode, pytest with a FakeClient, three sample emails. Feature reference: ideas ported, no code (D-16, C3) | 2026-12-15 |
| Prep interview | Team Q&A on 2026-12-15: timing, doc layout, practice repo use, team size, repo name, subagents, guards, advisor feedback, mascot, Nemotron id. Outcomes: D-14…D-19, A-08, A-09 | 2026-12-15 |
| Team decisions C1–C6 | 2026-12-15, after the interview: build the real app before the event; English only; practice repo as feature reference; `cacheComponents` off; shadcn/ui dropped; repo unchanged. Outcomes: D-14 (amended), D-16 (amended), D-18 (amended), D-20, D-21, D-22 | 2026-12-15 |

---

## External code & libraries

Status is what `package.json` lists on 2026-12-15. "Installed" means listed there, not yet verified by a run. Licences are filled only where `docs/BRIEF.md §4/§7` states them; check the rest at install and record them here.

| Name | What it does for us | Link | License | Status |
|---|---|---|---|---|
| Next.js 16.5.1 (App Router) | Framework; one process, `npm run dev` (D-01). `cacheComponents` off (D-20) | https://nextjs.org | verify at install | Installed |
| React 19.3.1 | UI | https://react.dev | verify at install | Installed |
| TypeScript 5 | Types across core, API, GenUI | https://www.typescriptlang.org | verify at install | Installed |
| Tailwind CSS 4.3.3 | Styling, "Calm Sea" theme; plain primitives (D-22) | https://tailwindcss.com | verify at install | Installed |
| shadcn/ui | Was planned for accessible primitives | https://ui.shadcn.com | MIT (brief §4) | Dropped (D-22) |
| Motion 15 | Nyu idle bob, blink, pop-in | https://motion.dev | MIT (brief §4) | Installed |
| Lucide React 1.91 | Icons | https://lucide.dev | ISC (brief §4) | Installed |
| Geist | Font | https://vercel.com/font | OFL (brief §4) | Not in package.json yet |
| Zod 4.6 | One schema for API input, AI output, component slots | https://zod.dev | verify at install | Installed |
| node:sqlite | Storage with transactions (D-02) | https://nodejs.org/api/sqlite.html | — (built into Node 24, no package) | Spike: works in plain Node 24.11 (ExperimentalWarning). Route-handler check pending (A-06) |
| openai 7.x (npm SDK) | Client for OpenRouter, `baseURL: https://openrouter.ai/api/v1` (D-08) | https://www.npmjs.com/package/openai | verify at install | Installed |
| @anthropic-ai/sdk 1.21 | Backup live AI, tool use with `input_schema` (D-08) | https://www.npmjs.com/package/@anthropic-ai/sdk | verify at install | Installed |
| Vitest 5 | Unit tests | https://vitest.dev | verify at install | Installed. 39 state-machine tests pass (`npx vitest run`) |
| Playwright 1.66 | One e2e happy path | https://playwright.dev | verify at install | Installed. No e2e test yet |
| canvas-confetti 1.9 | Confetti when Nyu celebrates approval | https://www.npmjs.com/package/canvas-confetti | ISC (brief §7) | Installed |

Nyu is an inline SVG we draw ourselves — no third-party artwork (brief §7).

---

## APIs & services

| Service | Used for | Pricing model | Auth / key location | Status |
|---|---|---|---|---|
| OpenRouter | Live GenUI, main hop. Model `nvidia/nemotron-3.5-super-vl:free` (D-08) | Free tier (`:free` model) | `OPENROUTER_API_KEY` in `.env.local`; key from https://openrouter.ai/keys. Model override: `OPENROUTER_MODEL` | Wired in `src/ai/providers.ts`; optional; recheck model on event day (A-07) |
| Anthropic API | Live GenUI, backup hop. Model `claude-haiku-5-5` (D-08) | Pay-per-use | `ANTHROPIC_API_KEY` in `.env.local`. Model override: `ANTHROPIC_MODEL` | Wired in `src/ai/providers.ts`; optional |

Neither key is required: preset mode runs on a clean clone (D-07).

Keys live in `.env.local` (git-ignored) and are read server-side only. Never commit a key; never expose one to a client bundle.

---

## Reference material

Docs, papers, articles, repos studied but not depended on.

**Earlier-project patterns** (brief "References"). Credited in the README. Adapt the idea, never copy code.

| Pattern | Origin (as named in the brief) | Used in |
|---|---|---|
| SLOTS + PINS catalog; pins merged over model props | GenUI-Education/synapse-v2 `lib/science/catalog.ts`; GenUI-Education/Synapse `backend/app/agents/component_composer.py` | `src/genui/catalog.tsx`, `plan.ts` (D-06) |
| Number guard: every number in the model's text must already be in the template | plant-load-radar `src/llm/writer.ts` | `numberGuard()` (D-06) |
| Verifier blocks approval if it disagrees; override audit-logged | FinAgent README (Verifier agent) | Credited pattern; not in the MUST scope |
| Research and pitch statistics | `reports/Hackathon insurance problem insights.md` | `docs/research.md` — not in this folder yet, unverified (A-10) |

**Practice-repo ideas carried over** (ideas, not code — D-16):

1. Rules may raise urgency, never lower it → deterministic score; the AI hint cannot change it (D-09).
2. Safe fallback + offline mock mode → preset/replay; the demo never crashes (D-07).
3. Append-only audit log with UTC timestamps → history rows (D-05).
4. 409 when deciding twice → 409 on any illegal transition (D-04).
5. Three demo inputs (normal / messy / urgent) → seed claims.
6. Replies never confirm coverage, liability or payout → pinned legal text.
7. Untrusted email inside a delimited `<email>` block → claim description inside a delimited data block.
8. FakeClient in tests → fake provider in GenUI tests.
9. SCQA pitch + "must mention" list (where AI vs plain code, what happens when AI is wrong, how verified, who did what) → pitch outline.
10. Duplicate flag (same policy + date) and stats → duplicate flag on claims and dashboard stats. **Adopted 2026-12-15 (C3, D-16).**
11. AI triage hint for officers → labelled hint, never changes the urgency score (C3, D-16, D-09).
12. AI-drafted message that the officer edits, then sends; template draft if AI is down (C3, D-16).

---

## Considered and rejected

| Option | Why it looked good | Why it lost | Recorded in |
|---|---|---|---|
| /newproject `refdocs/` layout | Standard scaffold layout | Brief already defines `docs/`; two trees means duplicate files | D-15 |
| Extending the Python practice repo | Working code, tests, demo samples | Different stack from the brief; breaks the integrity rule (code never copied) | D-16 |
| Python hook script | Practice repo is Python | Python not guaranteed on every laptop; Node 24 is | D-19 |
| AI-USAGE header hook | Enforces a required code rule automatically | Team declined in the interview; kept as a review rule | D-18 |
| test-runner subagent | AI recommended it with doc-keeper | Team chose doc-keeper only | Interview 2026-12-15 |
| Other Nemotron `:free` ids (`nemotron-3.5-lightning`, `nemotron-3-ultra-550b-a55b`, `nemotron-3-nano-omni-30b-a3b-reasoning`) | Free | List `tools` only, no `structured_outputs` (OpenRouter check 2026-12-15) | D-08 |
| Email-inbox triage input | Practice repo's core flow | Tenang is a form, not an inbox | PRD §5 |
| Bahasa Malaysia UI | Brief §2, §6 asks for it | Team dropped it (C2); big text, one step at a time and pictures cover the persona | D-21 |
| `cacheComponents` on (create-next-app default) | Next's default for new apps | Forbids the `runtime` export the A-06 spike needs; Suspense around every cookie and DB read | D-20 |
| shadcn/ui | Accessible primitives, MIT | Setup time; team chose plain Tailwind primitives (C5) | D-22 |
| Prep kit with no code | Keeps brief §3 "built today" literally true | Team chose to build before the event and bring it (C1) | D-14 |
