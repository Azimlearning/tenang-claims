/**
 * AI-USAGE: assisted
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03, AI_JOURNAL.md#J-17, AI_JOURNAL.md#J-24
 * Human review: — — (pending: wording of legal and warning text)
 *   PENDING REVIEW (P5, D-30): every "home." key and "docs.home.*" below is a draft. Not approved by the team yet.
 *   PENDING REVIEW (P6, D-38): every "policy." and "plan." key below is a draft (A-13). Not approved by the team yet.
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
  // Status-change emails (D-29). Placeholders in {braces} are filled by src/notify/messages.ts.
  "email.received.heading": "We received your claim",
  "email.received.body": "Thank you for reporting your accident. A claims officer will pick up your claim soon. You can follow every step on your claim tracker.",
  "email.in_review.heading": "An officer is now handling your claim",
  "email.in_review.body": "{actor} has started reviewing your claim. We will email you again whenever its status changes.",
  "email.info_requested.heading": "We need a little more information",
  "email.info_requested.body": "{actor} asked you a question about your claim:",
  "email.answered.heading": "The claimant answered your question",
  "email.answered.body": "{actor} replied to your request for more information. The claim is back in your review queue:",
  "email.approved.heading": "Your claim has been approved",
  "email.approved.body": "{actor} approved your claim. The reason given:",
  "email.rejected.heading": "Your claim was not approved",
  "email.rejected.body": "{actor} reviewed your claim and could not approve it. The reason given:",
  "email.reassigned.heading": "A claim has been assigned to you",
  "email.reassigned.body": "{actor} assigned this claim to you:",
  "email.cta.claimant": "Open your claim tracker",
  "email.cta.officer": "Open the claim",
  "email.footer": "Automatic message from Tenang, a demo app. All names and claims are fictional. Nothing in this email confirms cover, liability or a payout.",
  // Home (property) cover, D-30. PENDING REVIEW: drafts only, nothing here has been approved by a teammate.
  "rule.home.police": "For a break-in or theft, make a police report as soon as you can and keep the reference number.",
  "rule.home.fire": "For a fire, keep any fire and rescue report and do not throw away damaged items until your officer has seen them.",
  "rule.home.water": "For water damage, keep the damaged items and take photos before you clean up, if it is safe to do so.",
  "docs.home.police": "Police report reference (for a break-in or theft)",
  "docs.home.photos": "Photos of the damage",
  "docs.home.proof": "Receipts or proof of what was lost or damaged",
  "docs.home.access": "Date and time you found the damage",
  // Policy checks (P6, D-38). PENDING REVIEW: drafts only (A-13). Placeholders in {braces} are filled by code. Warnings never say what is covered.
  "policy.chooser.title": "Which policy is this about?",
  "policy.chooser.intro": "Your claim is filed under one of your own policies. The policy sets the car or property, and the dates it covers.",
  "policy.chooser.none": "There is no policy on your account, so a claim cannot be started in this demo.",
  "policy.chooser.change": "Choose a different policy",
  "policy.ended": "Ended on {date}",
  "policy.upcoming": "Starts on {date}",
  "policy.notChosen": "That policy cannot be used. Please choose one of your active policies.",
  "policy.label.policyNo": "Policy number",
  "policy.label.plan": "Plan",
  "policy.label.for": "Insured",
  "policy.label.period": "Period",
  "policy.label.sum": "Sum insured",
  "policy.label.excess": "Excess",
  "policy.label.addOns": "Add-ons",
  "policy.addOn.flood": "Flood and water damage",
  "policy.addOns.none": "None",
  "policy.card.claimant": "Your policy",
  "policy.card.officer": "Policy check",
  "policy.card.none": "No policy linked",
  "policy.card.noneBody": "This claim was made before policies were added and does not match one. Nothing was checked against a policy.",
  "policy.card.noFlags": "Nothing to flag from the policy check. An officer still decides.",
  "policy.card.flagsIntro": "Flags are warnings, not decisions. A claims officer decides what is covered.",
  "policy.live.intro": "Filing under {plan}, {insured}. Policy {no}, {start} to {end}.",
  "policy.readonly": "From your policy {no}. It cannot be changed here.",
  "policy.err.period": "Your policy {no} was not active on that date. It runs from {start} to {end}.",
  "policy.err.date": "Please give a valid date and time.",
  "policy.err.future": "The accident time cannot be in the future.",
  "policy.err.kind": "That incident type is not part of this cover.",
  "policy.err.beforePurchase": "Your policy {no} was bought after that time, and it does not cover an accident from before it was bought.",
  // Security review fixes (D-40): refusals and limits.
  "buy.err.plateTaken": "That plate is already on another person's active policy, so it cannot be added here.",
  "buy.err.addressTaken": "That address is already on another person's active policy, so it cannot be added here.",
  "buy.err.limit": "This demo allows 10 policies for each person, and you have reached that.",
  "claim.err.limit": "This demo allows 20 open claims for each person, and you have reached that. Please wait for some to be decided.",
  "rate.err": "You are doing that too often. Please wait a minute and try again.",
  "origin.err": "This request did not come from this site, so it was refused.",
  "policy.err.line": "That does not match the cover of this policy.",
  "policy.flag.not_in_plan": "Your plan may not cover this kind of incident. You can still send the claim. An officer decides.",
  "policy.flag.needs_add_on": "Flood and water damage usually needs an extra add-on, and this policy does not list it. You can still send the claim. An officer decides.",
  "policy.flag.over_sum_insured": "Your estimate is above the sum insured on this policy ({sum}). You can still send the claim. An officer decides.",
  "policy.flag.expiring_soon": "This policy ends on {date}.",
  "policy.check.policy": "Policy on file and active on the incident date",
  "policy.check.cover": "Incident type is not flagged by the policy check",
  "policy.check.limit": "Estimate is within the sum insured",
  "policy.check.noPolicy": "No policy is linked to this claim, so Tenang could not check it against a policy.",
  "policy.check.ok": "The policy check raised nothing.",
  // Dummy policies (D-39). Nothing here is real insurance.
  "policy.fake": "Dummy policy for this demo. The sums and prices are invented, and nothing here confirms cover or a payout.",
  "plan.comprehensive": "Comprehensive car plan",
  "plan.third_party_fire_theft": "Third-party, fire and theft car plan",
  "plan.third_party": "Third-party car plan",
  "plan.houseowner": "Houseowner plan (the building)",
  "plan.householder": "Householder plan (the contents)",
} as const;

/** The emergency phone number shown by the "call 999" priority action. */
export const EMERGENCY_NUMBER = "999";

export type TextKey = keyof typeof TEXT;

export function t(key: TextKey): string {
  return TEXT[key];
}

export const REQUIRED_DOC_KEYS: TextKey[] = ["docs.police", "docs.photos", "docs.licence", "docs.otherParty"];
export const REQUIRED_HOME_DOC_KEYS: TextKey[] = ["docs.home.police", "docs.home.photos", "docs.home.proof", "docs.home.access"];
