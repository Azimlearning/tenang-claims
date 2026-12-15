# Architecture

> Design from `docs/BRIEF.md §5–§6`, updated to the code as it stood on 2026-12-15 (C1–C6). Rewrite the parts that drift during P3.
> Code is being built now. Anything not yet in `src/` is marked *planned*.

## 1. Layers

Dependencies point down only. The core never imports React, AI SDKs or I/O (D-03).

| Layer | Folder | Holds | Rule |
|---|---|---|---|
| 1. Pure core | `src/core` | `status` `urgency` `deadlines` `holder` `money` `pins` `clock` | Deterministic. Time comes from an injected `Clock`. Fully unit-tested. |
| 2. Data + auth | `src/db`, `src/auth` | `store` (repository), `seed`; `session` (HMAC cookie), `guard` | Only layer that touches storage and cookies. |
| 3. GenUI and AI | `src/genui`, `src/ai`, `src/i18n` | `plan` `presets` `source` `replay/` `live` (`catalog`, `renderer` planned); `triage` `draft` `providers`; `en` (English only, D-21) | Model output is data, checked before render. All pinned text lives in `en.ts`. AI never throws: it returns a hint, a draft or a fallback. |
| 4. App + API | `src/app`, `src/app/api`, `src/server` | Claimant + officer pages, route handlers; `src/server` has `apiHandler`, `parseBody` (Zod), `json`, `apiError` | Every handler: guard → Zod → core → store. |

One process, `npm run dev` (D-01). Storage `node:sqlite`, or an atomic JSON file if the route-handler check fails (D-02, A-06). `cacheComponents` is off (D-20): pages render dynamically, and the spike uses `runtime = "nodejs"`.

## 2. Request flow: a status change

Example: Officer Mei Ling approves a claim.

```mermaid
sequenceDiagram
  participant UI as Officer page
  participant API as Route handler
  participant G as auth/guard
  participant Z as Zod schema
  participant C as core/status
  participant S as db/store
  UI->>API: POST status change {to, reason}
  API->>G: requireRole / requireOwnerOrOfficer
  G-->>API: 403 if wrong role or not owner
  API->>Z: validate body (enum, reason length)
  Z-->>API: 400 if invalid
  API->>C: look up (from, to, actor) in transition table
  C-->>API: 409 + plain message if not in table
  API->>S: changeStatus() in ONE transaction
  S-->>API: claim row + history row written
  API-->>UI: 200 + updated claim
```

1. **Guard** (D-11). Role and ownership are checked server-side in every handler.
2. **Zod**. Input shape, enums and length limits.
3. **Transition table** (D-04). Only pairs in §3 pass. Everything else → HTTP 409 with a plain message.
4. **One transaction** (D-05). Claim row update + history row insert commit together or not at all.
5. **History**. Who, from, to, reason, timestamp from the injected clock.

## 3. State machine (`src/core/status.ts`)

The table is the single source of truth (D-04). Where the brief §1 flow line reads "Info Requested → Approved / Rejected", this table wins: the claimant must answer first.

| From | To | Who | Reason required |
|---|---|---|---|
| Submitted | In Review | officer (takes it on, becomes assignee) | no |
| In Review | Info Requested | assignee | yes (the question) |
| Info Requested | In Review | claimant who owns it (answers) | yes (the answer) |
| In Review | Approved | assignee | yes |
| In Review | Rejected | assignee | yes |
| Approved, Rejected | — | — | terminal |

Every other pair → 409.

```mermaid
stateDiagram-v2
  state "In Review" as InReview
  state "Info Requested" as InfoRequested
  [*] --> Submitted
  Submitted --> InReview: officer takes it on
  InReview --> InfoRequested: assignee asks (reason)
  InfoRequested --> InReview: owner answers (reason)
  InReview --> Approved: assignee (reason)
  InReview --> Rejected: assignee (reason)
  Approved --> [*]
  Rejected --> [*]
```

## 4. Holder: "waiting on whom" (`src/core/holder.ts`)

Derived from status. Never stored separately.

| Status | Waiting on |
|---|---|
| Submitted | Officer (unassigned) |
| In Review | Officer (the assignee) |
| Info Requested | You (the claimant) |
| Approved, Rejected | Nobody |

## 5. Urgency score (`src/core/urgency.ts`)

Deterministic and explainable (D-09). Weights are illustrative (A-04).

```
score = (injured ? 50 : 0)
      + (not drivable ? 20 : 0)
      + (holder is Officer ? min(30, 2 × hours since last change) : 0)
      + (police deadline < 6 h AND no report yet ? 15 : 0)
```

- Queue sorts by score, descending. Each term that fires becomes a reason chip.
- The AI suggestion is a separate, labelled hint. It never changes the score.

## 6. Deadlines (`src/core/deadlines.ts`) — ASSUMED

Illustrative demo rules, with a footnote in the UI. All use the injected clock.

| Rule | Window | Id |
|---|---|---|
| Police report | 24 h from incident time | A-01 |
| Knock-for-knock notice (keep NCD) | 7 working days; weekends skipped; public holidays ignored | A-02 |
| Reply to an info request | 7 days | A-03 |

## 7. GenUI pipeline: SLOTS + PINS (`src/genui`)

The model never writes markup and never decides facts (D-06).

```mermaid
flowchart TD
  N["Stated needs + claim facts<br/>(description in a delimited data block)"] --> M{GENUI_MODE}
  M -->|preset default| P[presets.ts plan]
  M -->|replay| R["replay/*.json<br/>(incl. rogue.json)"]
  M -->|live| L1["OpenRouter nemotron-3.5-super-vl:free<br/>JSON, Zod, 1 retry"]
  L1 -->|error or 8 s timeout| L2["Anthropic claude-haiku-5-5<br/>tool use, input_schema"]
  L2 -->|error or 8 s timeout| P
  P --> V[Zod: LayoutPlan + slot schemas]
  R --> V
  L1 --> V
  L2 --> V
  V -->|invalid| FB["persona preset + log"]
  V --> MP["mergePins(): overwrite pinned fields<br/>from core/pins.ts"]
  MP --> NG["numberGuard(): numbers must be in pins"]
  NG -->|blocked| FB2["persona preset + log<br/>+ 'Blocked by guard' chip"]
  NG --> RD["renderer.tsx<br/>unknown component → skip + log"]
  FB --> RD
  FB2 --> RD
```

| Stage | What it guarantees |
|---|---|
| Plan source | `preset` (no network), `replay` (no network), `live` chain (D-07, D-08) |
| Zod | Only catalog ids; 1–8 blocks; slots bounded; `buddyLines` ≤ 140 chars, ≤ 4 |
| `mergePins` | Statuses, actions, deadlines, money, required docs, legal text come from code |
| `numberGuard` | Extra numbers rejected; dropped pinned numbers rejected |
| Renderer | Renders validated plans only; second line of defence for unknown components |
| Badge | "AI plan", "Replayed plan" or "Preset (AI unavailable)" |

Catalog MUST items: StepCard, CompactForm, ClaimTracker, HolderBadge, DeadlineClock, TowWarning, BuddyTip. STRETCH: PhotoChecklist, RouteExplainer, CallMeCard (`docs/BRIEF.md §6`).

## 8. Data model (brief level)

Field names are indicative. Final names are fixed in P1.

| Entity | Key fields | Notes |
|---|---|---|
| User | id, display name, role (`claimant` \| `officer`) | Seed: 2 claimants, 2 officers, all fictional |
| Claim | id, owner (claimant), assignee (officer, nullable), status, incident what / when / where / description, injured, drivable, police report filed, optional photo, last change time | 12 fictional seed claims across all statuses |
| History | claim id, actor, from, to, reason, timestamp (injected clock) | Append-only; written in the same transaction as the claim update (D-05) |
| Pins (derived) | statuses, holder + due time, deadlines, money, required docs, legal text keys | `buildPins(claim, now)`; identical for every persona |

- Money is integer sen (MYR); formatted only at the edge (D-12).
- Where a claimant's stated needs are stored (session or user row) is decided in P1.

## 9. Decisions cited

D-01 stack · D-02 storage · D-03 pure core · D-04 transition table · D-05 one transaction · D-06 SLOTS + PINS · D-07 GenUI modes · D-08 live chain · D-09 urgency · D-10 personas · D-11 auth · D-12 money · D-13 CI. Full text: [`DECISIONS.md`](DECISIONS.md).
