/**
 * AI-USAGE: assisted
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending: wording of legal and warning text)
 *   PENDING REVIEW (P5, D-29): every "home." key and "docs.home.*" below is a draft. Not approved by the team yet.
 */

// ALL pinned legal, warning and rule text. Pre-approved. The AI may pick a key, never write the words (D-06).
// HUMAN-OVERRIDE: brief planned en.ts + ms.ts → English only; the team dropped the Bahasa Malaysia feature (journal #J-04).

export const TEXT = {
  "tow.title": "Watch out for tow trucks you didn't call",
  "tow.body":
    "Only use a tow truck arranged by your insurer or one you called yourself. Do not sign anything or hand over your keys at the scene.",
  "rule.police": "Make a police report within 24 hours of the accident.",
  "rule.kfk": "Tell your own insurer within 7 working days to claim under knock-for-knock and protect your no-claim discount.",
  "rule.reply": "Please answer our question within 7 days so your claim keeps moving.",
  "rule.footnote": "Deadlines shown are illustrative rules for this demo, not legal advice. Public holidays are not counted.",
  "legal.noPromise": "Nothing on this page confirms cover, liability or a payout. A claims officer decides that.",
  "legal.fakeData": "Demo app. All names, plates and claims are fictional.",
  "docs.police": "Police report (copy or reference number)",
  "docs.photos": "Photos of the damage",
  "docs.licence": "Driving licence of the driver",
  "docs.otherParty": "Other driver's details, if known",
  // Home (property) cover, D-29. PENDING REVIEW: drafts only, nothing here has been approved by a teammate.
  "rule.home.police": "For a break-in or theft, make a police report as soon as you can and keep the reference number.",
  "rule.home.fire": "For a fire, keep any fire and rescue report and do not throw away damaged items until your officer has seen them.",
  "rule.home.water": "For water damage, keep the damaged items and take photos before you clean up, if it is safe to do so.",
  "docs.home.police": "Police report reference (for a break-in or theft)",
  "docs.home.photos": "Photos of the damage",
  "docs.home.proof": "Receipts or proof of what was lost or damaged",
  "docs.home.access": "Date and time you found the damage",
} as const;

export type TextKey = keyof typeof TEXT;

export function t(key: TextKey): string {
  return TEXT[key];
}

export const REQUIRED_DOC_KEYS: TextKey[] = ["docs.police", "docs.photos", "docs.licence", "docs.otherParty"];
export const REQUIRED_HOME_DOC_KEYS: TextKey[] = ["docs.home.police", "docs.home.photos", "docs.home.proof", "docs.home.access"];
