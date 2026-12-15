<div align="center">

<img src="docs/readme/logo.svg" width="140" alt="Nyu the sea turtle, the Tenang mascot">

# Tenang

**Follow your claim like a parcel. Calm by design.**<br>
A motor and home claims tracker where the claimant's screen adapts to what they need, the officer gets an urgency-sorted queue, and the AI helps but never decides.

<p>
  <img src="https://img.shields.io/badge/Hackathon-Problem_A%3A_Claims_Express-0f766e?style=for-the-badge" alt="Hackathon: Problem A, Claims Express">
  <img src="https://img.shields.io/badge/Tests-374_passing-2ea44f?style=for-the-badge" alt="Tests 374 passing">
  <img src="https://img.shields.io/badge/Data-fictional_only-6f42c1?style=for-the-badge" alt="Data: fictional only">
</p>

<sub>built with</sub>

<p>
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=flat&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React_19-20232a?style=flat&logo=react&logoColor=61dafb" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Zod_4-3068b7?style=flat&logo=zod&logoColor=white" alt="Zod 4">
  <img src="https://img.shields.io/badge/SQLite-003b57?style=flat&logo=sqlite&logoColor=white" alt="SQLite via node:sqlite">
</p>

<p>
  <img src="https://img.shields.io/badge/OpenRouter-Nemotron-6467f2?style=flat" alt="OpenRouter Nemotron">
  <img src="https://img.shields.io/badge/Anthropic-Claude_Haiku-d97757?style=flat&logo=anthropic&logoColor=white" alt="Anthropic Claude Haiku">
  <img src="https://img.shields.io/badge/Vitest-6e9f18?style=flat&logo=vitest&logoColor=white" alt="Vitest">
  <img src="https://img.shields.io/badge/Playwright-2ead33?style=flat&logo=playwright&logoColor=white" alt="Playwright">
  <img src="https://img.shields.io/badge/Mailtrap-sandbox_email-22d1ee?style=flat" alt="Mailtrap sandbox email">
</p>

<sub>Hackathon, 15 December 2026 · Problem A: Claims Express · built by four people</sub>

</div>

---

Sam's car is hit in a car park. Sam phones the insurer, is told "we'll email you", then hears nothing for a week. Officers work from a shared inbox and a spreadsheet, and nobody can see which claims are urgent or stuck. **Tenang** ("calm" in Bahasa Malaysia; the app itself is English only) lets a claimant report an accident or a home incident, then follow it like a parcel with a clear answer to "who is holding my claim now, and until when". An officer works one list, most urgent first.

The one rule it never breaks: **the AI never decides a fact.** Statuses, deadlines, money, required documents and legal text are pinned in code. A model may choose and order screen cards, word a note, or suggest a decision. A guard checks every word it writes, and an officer makes every real decision.

Repository: [github.com/Azimlearning/tenang-claims](https://github.com/Azimlearning/tenang-claims). Run locally only; there is no hosted demo.

> All people, policies, plates, addresses and amounts are fictional. Nothing in the app confirms cover, liability or a payout.

## What it does

| | |
|---|---|
| **Parcel-style tracking** | Submitted → In Review → Info Requested → Approved or Rejected, with who holds the claim, a deadline countdown and the full history. An impossible jump is refused (HTTP 409). Every change is hash-chained. |
| **A screen that adapts** | The claimant states needs (big text, one step at a time, show pictures, in a hurry, plain words) or picks a ready-made profile or answers a short quiz. The layout changes. The facts do not. |
| **Live AI layouts, kept safe** | A free OpenRouter model, with Claude Haiku as backup, arranges prebuilt cards and may add small free-form cards from safe pieces. Output is validated, pins are merged over it, numbers are checked, and bad plans fall back to a fixed preset. |
| **On-the-spot situations** | Code reads facts such as injured, car not drivable, night time, police report due soon. The matching action ("call 999", "police report due", "reply to your officer") moves to the top. |
| **Policies** | Every claim is filed under the claimant's own fictional policy. It fixes the plate or address and the dates. Impossible input is refused. Doubtful cover is flagged: "an officer decides". |
| **Car and home claims** | Two covers with their own incident types and rules. |
| **Photos with AI notes** | Photos are shrunk in the browser and stored. An AI note per photo tells the officer what is visible and which angles are missing. |
| **Tell your story** | Speak or type what happened. The form fills in, each field marked "Please check". Code checks times, plates and amounts. |
| **Super urgent** | A claimant can say "this cannot wait" with a fixed reason. It raises the one shared score. "Someone is hurt" shows the call-999 line. |
| **Officer queue and AI review** | Urgency-sorted queue with reason chips. "Review with AI" gives a checklist from code and a suggestion. It only pre-fills the action form, and it cannot suggest approving a claim with a cover or injury concern. |
| **Manager view** | Team dashboard, escalation list, reassign with a reason. A manager never approves or rejects. |
| **Status updates** | An AI-worded note in an in-app bell, and an email through a sandbox inbox. Status and dates come from code. |
| **Light and dark theme** | Toggle in the header, light by default. |

## Architecture

```mermaid
flowchart LR
    subgraph web["Browser · Next.js 16 + React 19"]
        claimant["Claimant screens<br/>adaptive GenUI"]
        staff["Officer and manager screens"]
    end
    subgraph server["Server · Next.js route handlers"]
        api["app/api/<br/>apiHandler + guard + Zod"]
        core["core/<br/>pure rules: status, urgency,<br/>deadlines, policy"]
        genui["genui/<br/>plan, pins, number guard"]
        ai["ai/<br/>triage, review, vision, notes, story"]
        notify["notify/<br/>email outbox"]
    end
    db[("node:sqlite<br/>claims, history, policies, photos")]
    llm["OpenRouter Nemotron,<br/>then Anthropic Claude Haiku"]
    mail["Mailtrap sandbox SMTP"]
    claimant -- "HTTP JSON" --> api
    staff -- "HTTP JSON" --> api
    api --> core
    api --> db
    api --> genui --> ai --> llm
    api --> notify --> mail
```

`src/core` is pure: no React, no AI, no I/O, and time is always passed in. Status changes go through one transition table, and every route checks who is calling and parses its input before doing anything. Model output is never trusted for facts. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Verified so far

| What | Result or where |
|---|---|
| Unit tests | 374 passing across 34 files (`npm run test`, run after the latest change) |
| Type check and lint | `npm run typecheck` and `npm run lint` clean at the same point |
| Live AI timing | Layout, story extraction and status notes answered in a few seconds on the free model; the figures and dates are in [`docs/CHANGELOG.md`](docs/CHANGELOG.md) |
| Browser journeys | One Playwright journey runs the whole claim lifecycle over the API and checks the tracker page. See Tests for the browser setup note |

## Honest limits

- **Demo auth only.** One shared demo password, a signed cookie, no sign-up, no password reset, no MFA, no login rate limit (D-23). Not production authentication.
- **Rules are assumptions.** Deadlines (police report 24 h, knock-for-knock notice 7 working days, reply 7 days), urgency weights, priority bands, plans and what each plan covers are fictional demo data marked `ASSUMED` in [`docs/DECISIONS.md`](docs/DECISIONS.md). Working days skip weekends only. They are not legal or insurance advice.
- **Hash chain key.** The history HMAC key lives in the database unless `HISTORY_HMAC_KEY` is set outside it, so someone with full database access can rewrite a chain (D-24).
- **Free models rotate.** The default model id must be rechecked before a demo. Without API keys the app uses fixed presets and still works.
- **Voice input** needs Chrome or Edge, and has not yet been tried in a real browser.
- **The injury keyword net is not negation-aware.** "Nobody was injured" still ticks "injured". It can only raise urgency, never lower it, so a real injury is not missed.
- **Emails** go to a sandbox inbox, or to the console without credentials. A failed email is retried only when the next event happens.
- **Fake data only.** No real people, insurers or policies. Local run only: no hosting, and CI never deploys.

## Run it locally

Requirements: Node 24 (for built-in `node:sqlite`) and npm. It runs with no keys (fixed presets); AI features need keys.

```bash
git clone https://github.com/Azimlearning/tenang-claims && cd tenang-claims
npm ci
cp .env.example .env.local   # every variable: docs/guides/env_setup.md
npm run dev                  # http://localhost:3000
```

Secrets go only in `.env.local`, which is never committed. Seed data loads on the first run: fictional claimants, officers, a manager, policies and claims. Sign in with a username below and the demo password `demo1234`.

| Account (user id) | Role | Stated needs |
|---|---|---|
| Pakcik Ahmad (`ahmad`) | Claimant | Big text, one step at a time, show me pictures |
| Aina (`aina`) | Claimant | "I'm in a hurry" |
| Officer Mei Ling (`meiling`) | Claims officer | Not adaptive |
| Officer Daniel (`daniel`) | Claims officer | Not adaptive |
| Manager Farah (`farah`) | Manager | Not adaptive |

### Layout modes

AI layouts are on by default when a key is set. Staff can switch mode in the header; claimants cannot (D-28). `GENUI_MODE` sets the default.

| Mode | What happens | Network |
|---|---|---|
| `live` | OpenRouter Nemotron, then Claude Haiku, then fixed preset; 8 s per hop | Yes |
| `preset` | Hand-written plan per persona | None |
| `replay` | Recorded model answers from JSON fixtures | None |
| `rogue` | A fixture where the "AI" tries to change pinned facts. The guard blocks it | None |

## Tests

| What | Command |
|---|---|
| Unit tests (core rules, store, guards, AI with a fake client) | `npm run test` |
| Types | `npm run typecheck` |
| Lint | `npm run lint` |
| Browser and API journeys | `npm run test:e2e` (starts its own server and database on port 3200; needs the Playwright browser: `npx playwright install chromium`) |

## Repository layout

```text
src/core/        pure rules: status, urgency, deadlines, holder, money, pins, policy, photos
src/db/          node:sqlite store and seed data
src/auth/        signed session and role guards
src/genui/       plan schema, presets, profiles, situations, free-form cards, number guard
src/ai/          triage, draft, review, photo notes, status notes, story extraction, provider chain
src/notify/      email outbox and SMTP transport
src/i18n/        all pinned text (English only)
src/app/         pages and api/ route handlers
src/components/  claimant, officer, manager, header and genui UI
e2e/             Playwright journeys
docs/            brief, PRD, decisions, plans, execution, security, research
docs/readme/     logo and screenshots for this README
pitch/           5-minute pitch
```

## Documentation

| Doc | What's in it |
|---|---|
| [`TASKS.md`](TASKS.md) | Where we are; doubles as status |
| [`docs/PRD.md`](docs/PRD.md) | Scope, phases, decision one-liners |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Why things are the way they are; assumed rules |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | Session-by-session history with what was really run |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Layers, state machine, GenUI pipeline |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Threats and controls |
| [`docs/TESTING.md`](docs/TESTING.md) | Test inventory and how to run |
| [`docs/research/genui-situations.md`](docs/research/genui-situations.md) | Research behind the profiles and situations |
| [`docs/guides/env_setup.md`](docs/guides/env_setup.md) | Every environment variable |
| [`AI_JOURNAL.md`](AI_JOURNAL.md) | What we asked the AI, and what we accepted, challenged or overrode |
| [`CLAUDE.md`](CLAUDE.md) | Operating brief for AI sessions |

## Integrity statement

- **Timing.** The app code was written on 2026-12-15, before the event, by the team's decision (D-14). It conflicts with the brief's rule that everything is built on the day. The team accepted that and says so here.
- **Earlier work.** One teammate built a claims platform before (in Java). Domain knowledge only, never code.
- **Practice repo.** A teammate's practice repo was the feature reference (D-16). Its ideas were re-implemented in this Next.js app. No code is copied.
- **AI use.** Logged in [`AI_JOURNAL.md`](AI_JOURNAL.md). Every source file carries an `AI-USAGE` header. Where a teammate's own reason is missing, it is left as "—" until they write it.
- **Credits.** Patterns re-implemented from our earlier projects (slots-plus-pins generative UI, a number guard on model text). Libraries: Next.js, React, Tailwind CSS, Zod, Vitest, Playwright, Motion, Lucide, canvas-confetti, the `openai` and `@anthropic-ai/sdk` packages, Nodemailer. The Nyu mascot is our own inline SVG. Licences are listed in [`docs/SOURCES.md`](docs/SOURCES.md).

## Screens

<table>
  <tr>
    <td width="50%"><img src="docs/readme/claimant-ahmad.jpg" alt="Claimant tracker with the officer's question first"><br><sub><b>Claimant tracker.</b> The officer's question comes first, in a "Do this first" frame, with the answer box right there.</sub></td>
    <td width="50%"><img src="docs/readme/claimant-aina.jpg" alt="Claimant tracker where the police report is due soon"><br><sub><b>Situation-aware.</b> The police report is due within hours, so that action leads the screen. Code decides this, not the AI.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/policy-chooser.jpg" alt="Choosing which policy a claim is about"><br><sub><b>Pick your policy.</b> The policy fixes the plate or address and the dates.</sub></td>
    <td width="50%"><img src="docs/readme/officer-queue.jpg" alt="Officer queue sorted by urgency"><br><sub><b>Officer queue.</b> Most urgent first, with the reason behind every score, an AI suggestion and a duplicate flag.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/officer-claim.jpg" alt="Officer claim view with policy check and urgency"><br><sub><b>Officer claim view.</b> Policy check with a cover flag ("an officer decides"), urgency reasons and the full history.</sub></td>
    <td width="50%"><img src="docs/readme/manager.jpg" alt="Manager team dashboard"><br><sub><b>Manager.</b> Team load, claims that need attention and reassign. No approve or reject.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/readme/ai-review.jpg" alt="AI review assistant on an officer claim"><br><sub><b>Review with AI.</b> A checklist computed in code, then the AI's suggestion with reasons and questions. "Use this suggestion" only pre-fills the form; the officer decides.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/readme/compare-profiles.jpg" alt="Standard and senior-friendly layouts of the same claim"><br><sub><b>Same claim, different people.</b> Staff compare page: ready-made profiles side by side. The layout changes; the pinned facts do not.</sub></td>
  </tr>
</table>

## Team

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/readme/team-fakhrul.png" width="140" alt="Fakhrul Azim Bin Ahmed Mardzukie"><br><b>Fakhrul Azim Bin Ahmed Mardzukie</b><br><sub><a href="https://github.com/Azimlearning">@Azimlearning</a></sub></td>
    <td align="center" width="25%"><img src="docs/readme/team-pavi.png" width="140" alt="Pavetran M Ravi"><br><b>Pavetran M Ravi</b><br><sub><a href="https://github.com/pavetran22">@pavetran22</a></sub></td>
    <td align="center" width="25%"><img src="docs/readme/team-afif.png" width="140" alt="Afif Iqbal Bin Adam"><br><b>Afif Iqbal Bin Adam</b><br><sub><a href="https://github.com/Afif2473">@Afif2473</a></sub></td>
    <td align="center" width="25%"><img src="docs/readme/team-abid.png" width="140" alt="Muhammad Abid Akhras"><br><b>Muhammad Abid Akhras</b><br><sub><a href="https://github.com/abidakhrs">@abidakhrs</a></sub></td>
  </tr>
</table>

All four are collaborators on this repository.

## Licence

No open-source licence has been chosen yet, so all rights are reserved.
