# Tenang — Changelog

> Mandatory session log. Add an entry after every session where code changed, a decision was made or a plan changed. Newest first. Corrections go in a new entry, never an edit to an old one.

Entry format:
```
### YYYY-MM-DD — short summary
- **Changed:** files and why
- **Decided:** decisions and reasons
- **Deviations:** anything that differed from the plan, and why
- **Verified:** what was run and the real result (not "should work")
- **Known issues / next steps:** what is left open
```

---

### 2026-12-15 — Manager role, theme toggle, claimant priority, GenUI groundwork

- **Changed:**
  - Manager role: `src/core/status.ts`, `src/core/types.ts`, `src/auth/guard.ts`, `src/db/{store,seed}.ts`, `src/app/manager/page.tsx`, `src/app/api/manager/reassign/route.ts`, `src/components/manager/*`, `src/components/header/Header.tsx`, `src/components/claimant/SignInPicker.tsx`, `src/app/officer/claim/[id]/page.tsx` (read-only for managers, with the reassign form), `src/components/officer/guard.ts`.
  - Theme: `src/app/globals.css` (class-based dark), `src/app/layout.tsx`, `src/components/header/{HeaderControls,ThemeToggleServer,theme}`.
  - Priority: `src/core/urgency.ts` (`urgencyBand`, `claimUrgency`), `src/components/claimant/{UrgencyCard,UrgencyPreview,bandTone}`, inserted in `src/app/claim/[id]/page.tsx` and `src/components/genui/reportForm.tsx`.
  - GenUI groundwork (the lane stopped early on a login error): `src/genui/explain.ts` (plain-English "why this layout", pinned-fact list, read-only audit of what a candidate plan tried), `src/genui/source.ts` (`PlanView` with source label and audit), `src/components/genui/{PinLock,context,DeadlineClock}` (density per stated need, lock badge on pinned values).
- **Decided:** D-23 (one priority band), D-24 (manager role), D-25 (theme toggle). A-11 (band thresholds). Reassigning keeps `updatedAt`, so the waiting clock is not reset.
- **Deviations:** The GenUI "Adapt this screen" panel, "Why this layout?" drawer and compare slide are not built yet.
- **Verified:** `npx tsc --noEmit`: 0 errors. `npx vitest run`: 20 files, 257 of 257 passed. Two tests were updated to match the changes (reassign keeps `updatedAt`; the injection test mocks `livePlanWithSource`). Pages were not rendered in a browser.
- **Known issues / next steps:** Finish the GenUI panels. A manager cannot reach the clock panel or `/api/stats`. The officer queue still duplicates `claimUrgency` inline.

---

### 2026-12-15 — Team decisions: real build brought in, English only, practice-repo features ported

- **Changed:** Docs updated to the team's 2026-12-15 decisions: `README.md`, `TASKS.md`, `docs/PRD.md`, `docs/DECISIONS.md`, `docs/SOURCES.md`, `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/SECURITY.md`, `docs/EIGHT-QUESTIONS.md`, `docs/plans/*`, `docs/execution/*`, `pitch/slides.md`. Added `CLAUDE.md`, `AI_JOURNAL.md`, `docs/CHANGELOG.md`, `docs/guides/env_setup.md`, `docs/guides/checklist.md`, `.env.example`. Merged `.gitignore` (the `.gitignore.next` file was removed). Added `.claude/` config: `settings.json`, `hooks/check_secrets.mjs`, `agents/doc-keeper.md`, `commands/` (session-end, plan-feature, status), `memory/preflight.md`. `docs/BRIEF.md` was not edited.
- **Decided:**
  - C1: the team builds the real app before the event and brings it. This replaces D-14 "prep kit, no code" and supersedes A-09. The README says the code was written before the event (2026-12-15). That conflicts with the brief's "built today" rule, and the team accepted the risk.
  - C2: English only. Bahasa Malaysia is dropped, with no `ms.ts` and no language toggle (D-21). The i18n parity test is removed. D-18 is now the secret hook only.
  - C3: Afif's practice repo is the feature reference. Ideas are ported, not code: AI triage hint, AI-drafted message the officer edits, keyword safety net (raise-only) with offline fallback, duplicate flag and stats (D-16).
  - C4: `cacheComponents` is off. No `"use cache"` (D-20).
  - C5: shadcn/ui is dropped for plain Tailwind primitives in `src/components/ui/primitives.tsx` (D-22).
  - C6: the event repo is still Azimlearning/tenang-claims.
- **Deviations:** The BM persona, the BM copy task and the i18n parity test are removed from the plans. The brief's "built today" rule is not met for code (accepted, disclosed in README).
- **Verified:** 39 state-machine unit tests passed (`npx vitest run`, 39 of 39, first run). A later run of the whole suite, after other lanes added files: 205 passed in 16 files. Secret hook, run by hand with stdin JSON: planted OpenRouter-shaped key in `src/x.ts` → exit 2; clean content → exit 0; garbage stdin → exit 0; planted key in `.env.local` → exit 0.
- **Known issues / next steps:**
  - No `.github/` CI workflow yet. No Playwright e2e test yet.
  - `next.config.ts` has no explicit `cacheComponents: false`. It is off by Next's default; the setting should be made explicit.
  - A-07 (Nemotron id) must be rechecked on event day. A-09 is superseded; whether the organisers allow pre-written code is not confirmed.
  - Public SVGs from create-next-app (`public/next.svg`, `public/vercel.svg`) are template defaults; check them against the no-branding rule.
