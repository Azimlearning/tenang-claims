# GenUI research: user profiles and situations

Why Tenang's adaptive screens look the way they do. It covers the ready-made profiles, the situations we react to, and what we refuse to do.
Prompt ref: `AI_JOURNAL.md#J-17`. Code: `src/genui/profiles.ts`, `src/genui/situation.ts`, `src/genui/freecard.ts`, `src/genui/presets.ts` (`presetFor`).

We only cite pages we read. We found no neutral, non-branded research on insurance-claim UX, so none is cited. Where a source gives numbers, we quote them with their context and do not reuse them as our own figures.

## Sources

| # | Source | What it says | How we use it |
|---|---|---|---|
| 1 | W3C WAI, *Older Users and Web Accessibility: Meeting the Needs of Ageing Web Users*. https://www.w3.org/WAI/older-users/ | Age-related changes in vision, dexterity, hearing and memory overlap with disability needs. Accessible design serves both, and the guidance is organised by ability, not age. | Profiles are built from **functional needs** (big text, one step, pictures), not from age. |
| 2 | W3C, *Making Content Usable for People with Cognitive and Learning Disabilities* (W3C Working Group Note, 2021). https://www.w3.org/TR/coga-usable/ | Patterns include "Use Clear Words", "Make Each Step Clear", "Make Short Critical Paths", "Provide Human Help" and "Avoid Data Loss and Timeouts". It notes these needs also affect people "under a temporary stress". | The `plainWords` need, the one-step wizard, the call card and saving form answers across a redesign. Stress after a crash is treated as a real, temporary need. |
| 3 | W3C, *Understanding SC 2.5.8: Target Size (Minimum)*. https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html | Pointer targets should be at least 24 by 24 CSS pixels. This helps people with tremors, one-handed use and devices in motion. | Quiz answers and profile cards are large buttons (min height 4rem), for a shaky hand at the roadside. |
| 4 | Nielsen Norman Group, Lexie Kane, *Usability for Older Adults: Challenges and Changes* (2019). https://www.nngroup.com/articles/usability-for-senior-citizens/ | Barriers that remain include tiny or light text, small targets, inflexible inputs and confusing error messages. It advises: "Focus on the error, explain it clearly, and make it as easy as possible to fix." | The "Senior-friendly" profile (bigger text, one step, pictures) and clear, per-field errors in the wizard. |
| 5 | Nielsen Norman Group, Jakob Nielsen, *Lower-Literacy Users: Writing for a Broad Consumer Audience* (2005). https://www.nngroup.com/articles/writing-for-lower-literacy-users/ | Lower-literacy readers read word for word and skip dense text. Put the key point first and use a single column. Its case study reports that plainer text also helped higher-literacy users. | The "Plain words" profile: short helper text (`PLAIN_HELP`), knock-for-knock explained, and the most important card first. |
| 6 | Nielsen Norman Group, Raluca Budiu, *A Checklist for Designing Mobile Input Fields*. https://www.nngroup.com/articles/mobile-input-checklist/ | Ask only for what you need, give good defaults, use phone features (camera, location) and accept any format. | "When" is pre-filled with now, required fields are pinned in code, and optional fields are marked. |
| 7 | GOV.UK Service Manual, *Structuring forms*. https://www.gov.uk/service-manual/design/form-structure | Start with "one thing per page": one question, decision or piece of information. It helps people focus, find their way through an unfamiliar process, use mobile and recover from errors. | The one-step wizard and the quiz (one question per screen, "Question 2 of 6"). |
| 8 | Digital.gov, *Writing for understanding* (Plain Language Guide Series). https://digital.gov/guides/plain-language/writing/ | Use active voice, present tense and verbs instead of hidden nouns ("You must do it", not "It must be done"). | The wording rules for hand-written FreeCards and for `plainWords` copy. |
| 9 | Smashing Magazine, Vitaly Friedman, *Designing For Stress And Emergency* (2025). https://smashingmagazine.com/2025/11/designing-for-stress-emergency/ | Under stress people get "cognitive tunneling": reading comprehension drops, fine motor skills get worse and patience runs out. Put high-priority actions first, single-task, and use good defaults and undo. | The **priority action** card ("Do this first") and situation-first ordering. Saved needs are never changed without "Keep this". |
| 10 | Clearleft, Sophie Count, *Designing for people in crisis*. https://clearleft.com/thinking/designing-for-people-in-crisis | In a crisis people process information less well. Avoid walls of text, put urgent actions near the top on mobile, use first-person button wording ("I need help now") and familiar patterns. | Emergency call action at the top when someone is hurt, short cards at night, and first-person quiz answers ("I'm helping someone"). |

## Ready-made profiles (picked, never inferred)

A profile is just a bundle of stated needs. Picking one sets the toggles; the person can still change each one. The names come from the brief. The descriptions talk about what the screen does.

| Profile | Who might pick it | Needs it sets | What the layout does |
|---|---|---|---|
| Standard | Anyone | none | A balanced screen: tow warning, express form, police deadline clock, a short line from Nyu. |
| Senior-friendly | Someone who wants bigger and slower | big text, one step, pictures | Large text everywhere, one question per screen, pictures next to choices, a big and calm Nyu. Sources 1, 4, 7. |
| Busy professional | Someone in a hurry who knows what they want | hurry | Every field on one short screen, two columns, Nyu small in the corner, dots-only tracker. Sources 6, 9. |
| Plain words | Someone who prefers everyday words | plain words, pictures | Plain helper text on each question, "knock-for-knock" explained, a "what happens next, in plain words" card on the tracker. Sources 2, 5, 8. |
| Helping a family member | Someone filling it in for someone else | plain words, one step | One question at a time, so a helper can read each one out loud. The quiz's "I'm helping someone" adds a card that speaks to the helper. Sources 2, 7. |

## Situations (from facts in code, plus what the person says in the quiz)

`situationFor(claim | draft, now)` reads only the claim, the server clock and the claimant's earlier claims. The quiz may add `roadside`, `injured` or `helping` for one preview only; these are never saved.

| Situation | Detected from | What changes |
|---|---|---|
| Just after the crash, at the roadside | Quiz: "At the roadside" | Tow warning first as a banner. An "If you are still at the scene" card: move away from traffic, hazard lights, photos before anything moves. Sources 9, 10. |
| Injured | Claim `injured` (open claim), or quiz "someone is hurt" | On the report screen, a **"Call 999 first"** priority action at the very top. The call card and tow warning move up, Nyu's mood is gentle, and an "If someone was hurt" card appears. Source 10. |
| At night | Server clock, 20:00 to 06:00 Malaysia time | Calm mood, a short "It is late" line from Nyu, short explanations. Source 9. |
| Car not drivable, waiting for a tow | Claim `drivable = false` (open claim) | Tow warning first. A "Waiting for a tow" card whose warning is a **pin** (the pinned tow text). |
| Deadline close | Police report not made and due within 6 hours | A priority action ("Your police report is due soon", with the pinned countdown) at the top. The police deadline clock comes next, urgent and large. On the claim page the real action buttons get a "Do this first" frame. |
| Officer asked for information | Status `info_requested` | "Your officer asked you something" priority action. The page frames the real reply buttons as "Do this first". |
| First claim ever | No earlier claims by this claimant | Claim route explained in detail (own insurer vs the other driver's). |
| Someone else filling it in | Quiz: "I'm helping someone" | A "Helping someone with their claim?" card: read each question out loud, use their car's details, and the call number as a pin. |
| Closed claim | Status approved or rejected | No priority action and no injured or tow changes. The page mood shows good news or a gentle tone. |

Every one of these changes only **order, emphasis and wording**. Deadlines, statuses, money, phone numbers and legal text still come only from pins. The priority action (which one, its words, its link) is chosen by code (`priorityActionFor`). The AI may place it but never write one.

## Free generation alongside the catalog

The AI can add up to 2 **FreeCards**: small cards built only from safe primitives (heading, text, bulletList, steps, callout, chips, iconRow, divider, pin). The rules:

- No HTML, markdown, links, images or handlers. Every node renders as a plain React element.
- Every text goes through `numberGuard`. Status or promise words are also blocked.
- A failing card is dropped and listed; the rest of the plan stays.
- Facts appear only through `pin` nodes that code fills in.

The offline presets carry hand-written FreeCards made from the same blocks. They pass the same checks.

## What we deliberately do NOT do

- We do **not** infer age, education, literacy, income, health or job from anything: not from the description, the name, typing speed or device. Profiles are offered; the person picks.
- We do **not** profile people or store a "type" for them. Only the needs they chose are saved, and only when they press "Keep this" or "Save my choices".
- Situation answers from the quiz are used for one preview and then forgotten.
- Situation flags come from facts already in the claim or the clock. We never guess a state of mind.
- The AI never decides a fact. It arranges vetted components and writes tone-only text, both checked by the guard.
- Profile wording describes needs ("Bigger text and one step at a time"), not demographics.
