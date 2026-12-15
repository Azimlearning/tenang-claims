# Architectural Decisions — Tenang

> Record decisions here so they aren't re-debated in future sessions.
> Format: **Decision** → **Why** → **Trade-offs / what was rejected**.
> Canonical one-line list lives in `docs/PRD.md` §7; this file expands the load-bearing ones under the same id.

An ADR is worth writing when the decision (a) is expensive to reverse, (b) will look arbitrary to a future reader, or (c) had a real alternative someone will propose again. Everything else is just a commit message.

Status: written 2026-12-15 before the event, amended the same day after the team's decisions (C1–C6). Code is being built now; see `TASKS.md`. D-01, D-03, D-12, D-13 and D-17 stay one-liners in the PRD.

---

## ADRs

### D-02 · node:sqlite with atomic JSON-file fallback, decided by the 0:25 spike

- **Decision:** Store claims, history and users in `node:sqlite`. At 0:25, a 5-minute spike proves it opens, writes and reads inside a Next.js route handler (`export const runtime = "nodejs"`). If it fails, switch at once to a JSON file with atomic write and log the switch.
- **Why:** Built into Node 24, so nothing to install on Windows. Gives real transactions for D-05 (brief §4).
- **Trade-offs / rejected:** A native SQLite package (install risk on Windows laptops). The JSON fallback has no real transactions; it is only a demo lifeline. Depends on A-06.
- **Spike result (2026-12-15):** `node:sqlite` works in plain Node 24.11. It prints an ExperimentalWarning. The route-handler check (A-06) is still pending.

### D-04 · State machine is a transition table; illegal jump → HTTP 409

- **Decision:** `src/core/status.ts` holds one table of (from, to, who, reason required). It is the single source of truth for the API and the UI. Every other pair returns HTTP 409 with a plain message.
- **Why:** The brief requires blocking impossible jumps (e.g. Submitted → Approved). A table is easy to test row by row and easy to explain to judges (brief §5).
- **Trade-offs / rejected:** Scattered `if` checks per route (drift, untestable). The brief §1 flow line suggests Info Requested → Approved; the table forbids it — the claimant must answer first (PRD §8, contradiction 5).
- **Carried over:** practice repo returned 409 when a claim was decided twice (idea 4); we generalise it to every illegal transition.

### D-05 · One transaction per status change: claim row + history row

- **Decision:** `store.changeStatus()` updates the claim and inserts a history row (who, from, to, reason, timestamp from the injected clock) in ONE transaction.
- **Why:** "Every status change is saved and shows in the claim's history" (brief §1). One transaction means status and history can never disagree.
- **Trade-offs / rejected:** Writing history in a second call (can be lost on error). Deriving history from logs (no single truth). Practice repo's append-only `audit_log` with UTC timestamps is the model (idea 3).

### D-06 · SLOTS + PINS generative UI

- **Decision:** The model returns only a LayoutPlan: ordered `{ component, slots }` blocks from a vetted catalog, slots bounded by Zod. `mergePins()` overwrites every pinned field from `core/pins.ts`. `numberGuard()` rejects model text containing a number not in the pins. Any failure → persona preset + log. Unknown component → skip + log.
- **Why:** The screen adapts to stated needs while statuses, actions, deadlines, money, documents and legal text stay identical for everyone (brief §2, §6). The rogue fixture proves it on stage.
- **Trade-offs / rejected:** Letting the model write markup or free text (cannot be verified). Fixed screens per persona only (no adaptivity story). Pattern credited to earlier projects (SLOTS + PINS catalog; number guard from Plant Load Radar) — adapted, not copied.

### D-07 · GENUI_MODE = preset | replay | live | rogue; demo runs on preset

- **Decision:** Mode set in `.env.local` (default `preset`) and from a small dev toggle. `rogue` is the on-stage fixture that tries to break the pins. The UI badge shows "AI plan", "Replayed plan" or "Preset (AI unavailable)".
- **Why:** No network dependency on stage; replay still shows real model output (brief §6, §11).
- **Trade-offs / rejected:** Live-only demo (Wi-Fi and free-tier risk). Practice repo's offline mock mode is the precedent (idea 2).

### D-08 · Live chain: OpenRouter Nemotron free → Anthropic Haiku → preset, 8 s per hop

- **Decision:** (1) OpenRouter via the `openai` npm SDK, `baseURL: https://openrouter.ai/api/v1`, model `nvidia/nemotron-3.5-super-vl:free`; ask for JSON only, validate with Zod, retry once with the error. (2) `@anthropic-ai/sdk`, `claude-haiku-5-5`, tool use with the schema as `input_schema`. (3) The persona preset. 8-second timeout per hop.
- **Why:** Free first; a reliable structured-output backup; never stuck. The model id comes from a check of https://openrouter.ai/api/v1/models on 2026-12-15: `nvidia/nemotron-3.5-super-vl:free` was the only free Nemotron listing `response_format` + `structured_outputs` (AI_JOURNAL J-01).
- **Trade-offs / rejected:** `nvidia/nemotron-3.5-lightning:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` list `tools` only — no structured outputs. Free models rotate (A-07). Anthropic costs money per call; it is the backup, not the main path.

### D-09 · Deterministic urgency score with reason chips

- **Decision:** `core/urgency.ts` computes a score from fixed weights (A-04) and returns reason strings shown as chips. The queue sorts descending. An AI suggestion, if any, is a separate labelled hint and never changes the score.
- **Why:** The officer must see why a claim is on top, and the order must be testable (brief §5).
- **Trade-offs / rejected:** AI-ranked queue (unexplainable, not repeatable). Practice repo idea 1: rules may raise urgency, never lower it; the AI cannot override them.

### D-10 · Personas from stated needs; officer view not adaptive

- **Decision:** The claimant picks needs ("Big text", "Show me pictures", "Guide me one step at a time", "I'm in a hurry"). English only (D-21). Nothing is inferred from age. Officer screens are dense and fixed.
- **Why:** Respectful and predictable; experts want density (brief §2).
- **Trade-offs / rejected:** Inferring a persona from age or behaviour (stereotyping, untestable).

### D-11 · Demo sign-in + HMAC cookie + guard in every route handler

- **Decision:** The landing page picks a seeded user (Pakcik Ahmad / Aina / Officer Mei Ling / Officer Daniel). Session is an HMAC-signed cookie via `node:crypto`. `requireRole()` / `requireOwnerOrOfficer()` run in EVERY route handler. A claimant cannot read another's claim or approve: 403.
- **Why:** Real server-side authorisation without building real auth in 3 hours (brief §5, §12).
- **Trade-offs / rejected:** Real auth/OAuth (time, out of scope). Client-side checks only (not security). Secret via `SESSION_SECRET`, random per process if unset (A-05).

### D-23 · Password sign-in replaces the demo picker (supersedes the sign-in part of D-11)

- **Decision:** Users sign in with a username (the seeded user id) and a password. Passwords are stored as `scrypt` hashes from `node:crypto`. The picker (`SignInPicker.tsx`) and the password-less `POST /api/session` are removed. The HMAC-signed cookie and the `requireRole` / `requireOwnerOrOfficer` guards in every route handler are kept as they were (D-11 still holds for authorisation).
- **Why:** The team agreed on 2026-12-15 to add a real login page. A password-less picker lets anyone sign in as any user, so it can't stay as the main path.
- **Trade-offs / rejected:** OAuth or OIDC (too much setup for the time left). Keeping the picker alongside login (rejected: it bypasses login). Demo passwords are shared and listed in the README; this is still demo auth, not production auth.
- **Why (in our words):** —

### D-24 · Tamper-evident hash chain for claim history and login events

- **Decision:** Each `history` row stores `row_hash = HMAC-SHA256(key, canonical fields + previous row's hash)`, per claim, starting from `LEGACY` for claims with pre-change rows. Each login attempt is a row in `auth_events` with the same chain over the whole table. The key is `HISTORY_HMAC_KEY` if set; otherwise a random key is generated once and stored in `settings`. Rows written before this change are reported as `legacy`, not failed.
- **Why:** The brief asks every change to be kept in history. A hash chain makes a silent edit visible to the officer view and the demo, without adding a server or external service.
- **Limitations (stated, not hidden):** If the key is stored in the same database, someone with full database access can rewrite the chain. The fix is to set `HISTORY_HMAC_KEY` from outside the database, or to anchor the latest hash somewhere external. Neither is done in this build.
- **Trade-offs / rejected:** Signing each row with a public-key signature (more setup, the same key-location question). A plain SHA-256 with no key (rejected: anyone can recompute it after an edit).
- **Why (in our words):** —

### D-14 · Real build before the event, brought in (amended 2026-12-15)

- **Decision:** (C1) The team builds the real app before the event and brings it. The team's words: "Real build here, bring it." This replaces the earlier rule of a prep kit with no code.
- **Why:** The team's decision on 2026-12-15 (C1). No further reason is recorded here.
- **Trade-offs / rejected:** Brief §3 says "everything is built today, in this repo", and that is not met for code. The team accepted that risk, and the README integrity statement says so. Rejected: the earlier prep-kit rule. The organisers' view on pre-written code is not confirmed (A-09, superseded). Any claim about the event must say the code was written before the event, never that it was built at the event.

### D-15 · One `docs/` tree; TASKS.md doubles as STATUS

- **Decision:** Use the brief's `docs/` layout. Drop /newproject's `refdocs/` folder. `TASKS.md` carries the running clock and status.
- **Why:** The brief already names `docs/` files as deliverables. One place to look under time pressure (interview).
- **Trade-offs / rejected:** `refdocs/` layout (two trees, duplicate files). A separate STATUS.md (one more file to keep in sync).

### D-16 · Practice repo: feature reference; ideas ported, no code

- **Decision:** Afif2473/hackathon-practice-1 (Python/FastAPI email triage) is the feature reference (C3). We port its ideas into the Next.js stack and never its code: (1) AI triage hint for officers; (2) AI-drafted message that the officer edits and then sends; (3) keyword safety net that can only raise urgency, with a safe offline fallback; (4) duplicate flag and stats. Credited in the README and in `docs/SOURCES.md`.
- **Why:** The team's decision on 2026-12-15 (C3). Integrity rule: reuse knowledge, never code (brief §3).
- **Trade-offs / rejected:** Extending the Python repo (wrong stack). Email-inbox input is still rejected (Tenang is a form). Duplicate detection moved from rejected to adopted.

### D-18 · Guards: secret-literal hook only; AI-USAGE header stays a review rule

- **Decision:** A PreToolUse hook (`.claude/hooks/check_secrets.mjs`) blocks secret literals: OpenRouter and Anthropic key patterns, high-entropy literals near key/secret/token/password, and private key blocks. The i18n key-parity test is dropped, because English only leaves one copy of the pinned text (D-21). The AI-USAGE header is checked in review, not by a hook.
- **Why:** Secrets only in `.env.local` is a hard rule (brief §3). The interview chose the secret hook plus a parity test; the parity test went with the English-only decision (C2).
- **Trade-offs / rejected:** AI-USAGE header hook (AI recommended it; team declined in the interview). The header is still required by brief §8, checked in review.

### D-19 · Hook script is Node (`.mjs`), not Python

- **Decision:** `.claude/hooks/check_secrets.mjs` runs on Node.
- **Why:** Node 24 is on every teammate laptop per the brief's "Confirm before 0:20"; Python is not guaranteed (scaffold decision).
- **Trade-offs / rejected:** Python hook (the practice repo is Python, but a missing interpreter would silently break the guard).

### D-20 · cacheComponents off; create-next-app default overridden

- **Decision:** `cacheComponents` stays off (C4). Pages render dynamically. No `"use cache"`. No Suspense wrapped around every cookie or DB read.
- **Why:** create-next-app 16.5.1 enabled `cacheComponents` by default. With it on, the `runtime` export is forbidden, and the A-06 spike needs `export const runtime = "nodejs"`. Every cookie or DB read would also need Suspense. See AI_JOURNAL J-02.
- **Trade-offs / rejected:** Keeping the default and working around it (more code, no gain for a local demo). `"use cache"` (not needed). `next.config.ts` has no explicit `cacheComponents: false` yet; it is off by Next's default. Make it explicit.

### D-21 · English only; Bahasa Malaysia dropped

- **Decision:** The app is English only. No `ms.ts`, no language toggle, no BM copy anywhere (C2). Pakcik Ahmad's needs are big text, one step at a time, and show me pictures. Aina's need is "I'm in a hurry".
- **Why:** The team's decision on 2026-12-15 (C2). No further reason is recorded here.
- **Trade-offs / rejected:** Bilingual copy, which brief §2 and §6 ask for. The execution docs had a BM-speaker review step; that step is removed. The key-parity test, which only mattered for two languages (D-18). This is a team override of the brief (AI_JOURNAL J-04).

### D-22 · shadcn/ui dropped for plain Tailwind primitives

- **Decision:** No shadcn/ui. Shared UI pieces live in `src/components/ui/primitives.tsx` (Button, Card, Badge, STATUS_TONE, Field, inputClass, cx), styled with the theme tokens in `src/app/globals.css` (C5).
- **Why:** The team's decision on 2026-12-15 (C5), to save setup time. See AI_JOURNAL J-08.
- **Trade-offs / rejected:** shadcn/ui (MIT, accessible primitives, but setup and install steps cost time). We now own a smaller set of components, so accessibility checks are manual (`docs/TESTING.md`).

### D-25 · One priority band for claimant, officer and manager

- **Decision:** `urgencyBand(score)` and `claimUrgency(claim, now)` in `src/core/urgency.ts` are the only source of the High / Medium / Low priority. The claimant tracker (`UrgencyCard`), the report-form preview (`UrgencyPreview`), the officer queue and the manager dashboard all use it. The claimant also sees the AI's suggested priority and summary in a separate box labelled as a suggestion. It is hidden when `needsReview` is true or `numberGuard` fails.
- **Why:** User request 2026-12-15: "urgency classification works on the user and the officer as well", with the AI suggestion shown too. One function means the screens can never disagree.
- **Trade-offs / rejected:** Showing the AI priority as the official one (rejected: the AI never decides facts). Thresholds are ASSUMED (A-11).

### D-26 · Manager role: oversee and reassign, never decide

- **Decision:** A third role, `manager` (seed user Manager Farah, fictional). `/manager` shows team workload per officer, counts by priority band, and an escalation list (high priority and unassigned, waiting over 3 days, or a deadline overdue). A manager can read every claim and reassign it to another officer with a required reason (`store.reassign`, one transaction, internal history row). `checkTransition` refuses every status move by a manager (403). Reassigning does not touch `updatedAt`, so the waiting clock keeps running. The default DB file moved to `./data/tenang-v2.db` because the old file's role CHECK has no `manager`, then to `./data/tenang-v3.db` when user ids became plain names.
- **Why:** User request 2026-12-15. Only the assigned officer decides a claim; the manager oversees.
- **Trade-offs / rejected:** Manager can approve/reject (rejected by the user). The manager cannot use the demo clock panel or `/api/stats` yet.

### D-27 · Light/dark theme toggle, default light

- **Decision:** A sun/moon toggle in the header. The choice is stored in the `tenang_theme` cookie (1 year). `layout.tsx` reads it on the server and sets `class="dark"` on `<html>`, so there is no flash. Tailwind's `dark:` variant follows the class. Light is the default.
- **Why:** User request 2026-12-15. Light reads better on a projector.
- **Trade-offs / rejected:** Following the OS setting (the old behaviour; rejected as the default).

### D-28 · Live AI layouts by default; demo switch for staff only; fast Nemotron

- **Decision:** With no `GENUI_MODE` set, screens are generated live whenever an AI key exists (else the preset). Claimants never see the mode switch, and the switch cookie is ignored for them; officers and managers keep it, relabelled in plain words ("AI designs live", "AI, recorded earlier", "Fixed (no AI)", "Rogue AI test"). The AI chain stays OpenRouter (free Nemotron) first and Anthropic second, as the team asked; `AI_PRIMARY=anthropic` swaps them. Nemotron's reasoning is turned off with OpenRouter's `reasoning: { enabled: false }` (`OPENROUTER_REASONING=on` restores it).
- **Why:** User feedback 2026-12-15: the "GenUI mode" menu was confusing, and the wow factor is on-the-spot generation. With reasoning on, Nemotron took over 8 s and hit the hop timeout; with it off, a live layout took 2.4–3.8 s on the dev server (two runs).
- **Trade-offs / rejected:** Anthropic first (faster and steadier, but paid; the team prefers the free model first). Free models rotate (A-07), so the Anthropic backup stays.

### D-29 · Status-change emails through an outbox, sent to the Mailtrap sandbox

- **Decision:** Route handlers queue an email in a `notifications` table after the status change commits, and send it after the response (`after()`). SMTP through `nodemailer` to Mailtrap's sandbox inbox; with no credentials the email is logged instead. Recipients are fake `<user id>@example.test` addresses.
- **Why:** A slow or dead mail server must not block or undo a claim decision. The sandbox inbox keeps the demo local and reaches no real person. Queuing in the routes, not in `changeStatus`, means the seed sends nothing.
- **Trade-offs / rejected:** Sending inside `changeStatus` (rejected: ties claims to the mail server). Mailtrap's own SDK (rejected: plain SMTP can switch provider by config). The queue write is separate from the status transaction, so a crash between the two loses that email. Failed emails retry only when the next event triggers a send, up to 3 attempts.
### D-30 · Home (property) cover beside car cover: a claim line and its own incident types

- **Decision:** A claim has a `line`: `vehicle` (car, the original flow) or `property` (home). The first step of a new claim asks which one applies. Home incident types are break-in or theft at home, house fire, flood or water damage, and storm or fallen tree; `other` is shared. A home claim gives a property address instead of a plate, and its duplicate flag matches the address and the Malaysia incident day. Home claims have no tow warning, no knock-for-knock deadline and no 24-hour police deadline. Their rules and documents are pinned text marked PENDING REVIEW.
- **Why:** The team wants the same claim flow for property. A single form with car-only questions for a house would confuse claimants. Keeping one queue lets officers see both.
- **Trade-offs / rejected:** One form with every incident type (rejected: car-only questions would show for a house). A policy-number field instead of an address (rejected for now: the address is simpler for the demo and matches the duplicate idea). Inventing a home deadline (rejected: no rule has been approved).
- **Why (in our words):** —

### D-31 · Claimant can mark a claim "super urgent"

- **Decision:** On the report form (opt-in switch) or the tracker (button), the claimant picks a fixed reason (someone is hurt, stranded, blocking the road, other) and may add a 200-character note. It adds a reason "Marked super urgent by the claimant" worth 30 points to the one score (`urgencyScore`), so the claimant, officer queue and manager view all move together. "Someone is hurt" also raises the injured flag (raise-only, like the keyword net) and shows the pinned "call 999" line. Owner only, open claims only; the note is untrusted text shown as plain text.
- **Why:** User request 2026-12-15.
- **Trade-offs / rejected:** Forcing High for any urgent mark (easy to abuse; alone it is Medium, with any other reason High). Weight is ASSUMED (A-12).

### D-32 · AI review assistant for officers: the AI suggests, the officer decides

- **Decision:** "Review with AI" on the officer claim view: a checklist computed in code (police report, estimate, duplicate, injury, drivable, keywords, waiting time) plus an AI recommendation (approve / request info / reject / escalate) with reasons, questions and a draft reason. "Use this suggestion" only pre-fills the action form. Code caps: approve becomes escalate if injured or duplicate, request info if the police report is missing; reject always notes that a human writes the final reason. All model text passes `numberGuard` and a cover/payout filter. No DB writes. Hidden for managers.
- **Why:** User request 2026-12-15: AI should help officers approve faster where suitable.
- **Trade-offs / rejected:** Auto-approve (the AI never decides facts). A trained fraud-risk model was offered and declined by the user for now.

### D-33 · AI-written status notifications

- **Decision:** When an officer changes a status, the transition route queues (with `after()`) a short AI-written note to the claimant, matched to their stated needs. The status, the next step and any deadline come from code; the model only words them. Every body passes `numberGuard`; on failure or no key, a fixed template from `en.ts` is used. A bell in the header lists unread notes; marking read is owner-only.
- **Why:** User request 2026-12-15 (chosen AI feature: status updates). Brief bonus list names status-change notifications. Works beside the email outbox (D-29): the email tells the other party; this note is the claimant's in-app message.
- **Trade-offs / rejected:** Email/SMS (no external services in the demo). Model-decided status text (status is pinned).

### D-34 · AI looks at claim photos

- **Decision:** After a photo upload, a vision call (same provider chain, 12 s) writes a short note: what is visible, damaged parts, and whether it looks like a vehicle. Notes are stored on the photo row and shown under each photo; code lists missing angles from the notes. The note is advice for the officer only; it never sets a status, amount or flag.
- **Why:** User request 2026-12-15 (chosen AI feature: AI looks at photos).
- **Trade-offs / rejected:** Damage cost estimates from photos (money is pinned; the AI never gives amounts).

### D-35 · "Tell your story": speech or text to form fields

- **Decision:** On the report form, the claimant speaks (browser speech recognition, Chrome/Edge) or types the story; `/api/claims/extract` asks the model for form fields. Code resolves relative times, drops plates and amounts not present in the story, and runs the keyword net raise-only, so "injured" is never lowered by the model. Filled fields are marked "Please check"; nothing is submitted without the claimant.
- **Why:** User request 2026-12-15 (chosen AI feature: tell your story by voice).
- **Trade-offs / rejected:** Server-side audio transcription (more cost and a paid API). Known quirk: the keyword net is not negation-aware ("nobody was injured" sets injured), on purpose.

### D-36 · Ready-made profiles, situations and safe free-form AI cards

- **Decision:** Five ready-made profiles (Standard, Senior-friendly, Busy professional, Plain words, Helping a family member) set stated needs; `plainWords` is an optional need that changes wording, not a persona. "Redesign for me" is a short skippable quiz. `situationFor()` derives the situation from code facts only (injured, not drivable, night, police report due soon, first claim, closed, info requested); quiz answers can add a preview-only situation, never saved. The situation reorders the layout and is passed to the AI. A `PriorityAction` card is chosen by code and always shown when it exists. The AI may add up to two `FreeCard`s built from safe primitives (heading, text, list, steps, callout, chips, icons, divider, pins filled by code); each passes `numberGuard` and a ban on status and promise words, and a failing card is dropped alone. "Why this layout?" is removed from claimant screens and kept on the staff compare page.
- **Why:** User requests 2026-12-15: more visible GenUI, premade profiles (elderly, busy, less educated), a question-based redesign, actions that appear earlier by situation, remove "Why this layout?". Research notes in `docs/research/genui-situations.md`.
- **Trade-offs / rejected:** Raw model HTML or JSX (unsafe). A "child" profile became "Helping a family member" (children do not file motor claims).


### D-37 · Claim photos are stored and shown to the claim's readers

- **Decision:** Photos picked on the report form are shrunk in the browser (longest side 1600 px, JPEG), uploaded after the claim is created, and stored in a `photos` table (BLOB). `POST /api/claims/[id]/photos`: owner only, open claims only, 2 MB and 6 photos at most, type decided by magic bytes (JPEG/PNG/WebP only). `GET …/photos/[photoId]`: owner, officer or manager, served with the sniffed type and `nosniff`. The claimant's tracker can add more photos; the officer and manager see them on the claim view.
- **Why:** User bug report 2026-12-15: photos never appeared on either side; the form only previewed them locally.
- **Trade-offs / rejected:** Files on disk (more moving parts for a demo). SVG and GIF refused (SVG can carry script). Re-encoding in the browser also drops metadata such as GPS.


### D-38 · Claims are checked against the claimant's own policy

- **Decision:** Every claim is filed under one of the claimant's own (fictional) policies. A `policies` table holds plan, plate or address, period, sum insured, excess and add-ons; `claims.policy_id` links them (old claims are backfilled once by claimant + plate or address; no match stays "No policy linked"). `POST /api/claims` needs `policyId` (404 missing, 403 not the caller's), takes the line from the policy, copies the plate or address from it (client values are ignored; a `line` that disagrees is 400), and runs the pure `checkClaimAgainstPolicy`. **Errors (400, with the field):** date outside the policy period, date in the future, incident type of the other line. **Flags (claim goes through, "may not be covered, an officer decides"):** type not in the plan, flood without the add-on, estimate above the sum insured, plus an info note when the policy ends within 30 days. The same check runs live in the report form, on the tracker ("Your policy"), on the officer and manager view ("Policy check"), and in the AI review checklist, where code turns an "approve" into "escalate" when a cover flag exists. All wording is pinned in `src/i18n/en.ts`; the AI never states cover, limits, excess or payout.
- **Why:** User request 2026-12-15: input validation should relate back to a person's own insurance, to the policy they actually hold.
- **Trade-offs / rejected:** Refusing every uncovered type (cover is an officer's call, so it only warns). Trusting a plate typed by the claimant (the policy fixes it). Real policy wording or payout maths (out of scope; `legal.noPromise` still applies). Plans, table, limits and seed policies are ASSUMED (A-13).

---


### ASSUMED business rules (brief §12: "DECISIONS.md lists each ASSUMED rule")

These are illustrative demo rules, not insurer or actuarial rules. Mark them `// ASSUMED:` in code and footnote them in the UI.

| Id | Rule | Where | Confirm by / how |
|---|---|---|---|
| A-01 | Police report due 24 h from incident time | `core/deadlines.ts` | Stays labelled ASSUMED; covered by deadline tests with a fixed clock. Ask an advisor at the event if one is available |
| A-02 | Knock-for-knock notice 7 working days; weekends skipped, public holidays ignored | `core/deadlines.ts` | Stays labelled ASSUMED; log "public holidays ignored" as a known limitation in the README |
| A-03 | Info-request reply window 7 days | `core/deadlines.ts` | Stays labelled ASSUMED; tested with a fixed clock |
| A-04 | Urgency weights: injured +50; not drivable +20; +2/h while waiting on officer, cap 30; police deadline < 6 h with no report +15 | `core/urgency.ts` | Stays labelled ASSUMED (illustrative, not actuarial); table-driven urgency tests |

### Other working assumptions

| Id | Assumption | Confirm by / how |
|---|---|---|
| A-05 | Env var names SESSION_SECRET, OPENROUTER_MODEL, ANTHROPIC_MODEL, TENANG_DB_PATH (default `./data/tenang.db`); unset SESSION_SECRET → random per-process secret with a warning — named at scaffold, not in brief | P0: fresh clone, no `.env.local`, `npm run dev` must start; `.env.example` and `docs/guides/env_setup.md` must agree |
| A-06 | node:sqlite opens/writes/reads inside a Next.js route handler (`runtime = "nodejs"`) on Windows | Plain Node 24.11 spike works (D-02). Route-handler check still pending. Fail → JSON store (D-02), log it |
| A-07 | `nvidia/nemotron-3.5-super-vl:free` is still listed on event day | Event day: re-run the OpenRouter models check (https://openrouter.ai/api/v1/models); confirm it still lists `structured_outputs` |
| A-08 | Team names, P1–P4 assignment, build start time | Fill the `<<…>>` blanks in TASKS.md |
| ~~A-09~~ | ~~Rules allow bringing pre-written planning docs (no code) if disclosed~~ | **Superseded 2026-12-15 by C1** (D-14 amended): the team builds the real app before the event and brings it. The organisers' view is still unconfirmed; ask at the event and record the answer in TASKS.md |
| A-10 | `docs/research.md` source is not in this folder; its statistics are unverified | At the event: copy `reports/Hackathon insurance problem insights.md`; verify any statistic before it goes on a slide (brief §11) |
| A-11 | Priority bands: High ≥ 50 points, Medium 20–49, Low < 20 (injury alone is High); "stuck" means waiting over 3 days | Confirm with the team before the demo; change `BAND_THRESHOLDS` in `src/core/urgency.ts` |
| A-12 | A claimant "super urgent" mark is worth 30 points (alone Medium, with any other reason High) | Confirm with the team; change `WEIGHTS.claimantUrgent` in `src/core/urgency.ts` |
| A-13 | The plans, the coverage table, the limits and the seed policies are fictional demo data (`src/core/policy.ts`, `src/db/seed.ts`) | Confirm with the team before the demo; replace with the team's own rules or drop the flags (D-38) |

---

### D-39 · Dummy policies to buy, on the shared policy system

- **Decision:** A claimant can buy a dummy policy from "Buy policy" (vehicle or property). Car covers: collision, theft, windscreen; home covers: break-in, fire, flood and water, storm and fallen tree. A dummy total (insured amount and monthly payment) is recomputed on the server from the cover ids. The buy saves a normal `policies` record (D-38), with the plan and flood add-on derived from the covers, and its covers and monthly payment kept in two new columns. Plate or address is required. A claim whose estimate is above the policy's sum insured is a flag, not a refusal: the claim still goes through and the officer decides (the same as the other D-38 checks).
- **Why:** User request 2026-12-15: a buy page and a dummy policy to view later, so claims can be checked against an amount the policy has.
- **Trade-offs / rejected:** A hard refusal over the sum insured (first built, then changed on 2026-12-15 so the officer decides). A second, separate policy table (two policy systems would disagree on the same claim). Letting the browser set a price (the server recomputes it). Real premiums or wording (out of scope; `legal.noPromise` still applies). Prices are ASSUMED (A-13).

### D-40 · Security hardening from the 2026-12-15 review

- **Decision:** Fix the findings from `docs/SECURITY-REVIEW-2026-12-15.md` in code. The session cookie becomes `<userId>.<expMs>.<epoch>.<hmac>` with a 7-day expiry and a per-user epoch that sign-out bumps (S-03, S-16), plus the `Secure` flag in production (S-12). Four safe headers and no `X-Powered-By` (S-04). Per-user rate limits on AI and write routes (`src/server/ratelimit.ts`, S-08). Claimants get a trimmed claim view without staff fields (`src/server/claimView.ts`, S-14). Plus the business-rule and audit fixes cited by id in `src`.
- **Why:** The review found 4 Medium and 9 Low issues; the demo is public on GitHub.
- **Trade-offs / rejected:** A full script CSP (needs per-request nonces; only `frame-ancestors` is set). Real auth with passwords for claimants (out of scope, D-11). Why (in our words): —

---

## Working assumptions (`ASSUMED:`)

Not decisions — guesses made to keep moving. Each one must be confirmed or killed before anything load-bearing is built on it. When one is resolved, delete it here and write a real ADR above.

## Advisor feedback

Brief §13 Q5: "Anything an advisor (software, QA or business analysis) told us to change." Record each item here and link the ADR it changed.

| Date | Advisor | What they said | What we changed | ADR |
|---|---|---|---|---|
| — | — | nothing yet (2026-12-15) | — | — |
