/**
 * AI-USAGE: assisted
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03, AI_JOURNAL.md#J-17
 * Human review: — — (pending: wording of legal and warning text)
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
  "urgent.callNow": "If anyone is badly hurt or in danger, call 999 now. This app cannot send help.",
  "urgent.what": "Marking a claim super urgent puts it at the top of the officers' list. It does not change what you are owed.",
  "docs.police": "Police report (copy or reference number)",
  "docs.photos": "Photos of the damage",
  "docs.licence": "Driving licence of the driver",
  "docs.otherParty": "Other driver's details, if known",
  // Priority actions (J-17): code picks one from the situation; the AI may only place it on the screen.
  "action.emergency.title": "Someone is hurt? Call 999 first.",
  "action.emergency.body": "Get help for the injured person before anything else. This form can wait.",
  "action.emergency.cta": "Call 999",
  "action.police.title": "Your police report is due soon",
  "action.police.body": "Made it already? Tell us with the button in your actions. Not yet? Any police station can take it.",
  "action.police.cta": "Go to my actions",
  "action.reply.title": "Your officer asked you something",
  "action.reply.body": "Answer it so your claim keeps moving.",
  "action.reply.cta": "Answer now",
} as const;

/** The emergency phone number shown by the "call 999" priority action. */
export const EMERGENCY_NUMBER = "999";

export type TextKey = keyof typeof TEXT;

export function t(key: TextKey): string {
  return TEXT[key];
}

export const REQUIRED_DOC_KEYS: TextKey[] = ["docs.police", "docs.photos", "docs.licence", "docs.otherParty"];
