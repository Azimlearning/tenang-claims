/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { HOUR_MS } from "../core/clock";
import { policeReportDue } from "../core/deadlines";
import type { Claim } from "../core/types";

// SITUATION AWARENESS (J-17). What is going on right now, read from facts in code: the claim (or the report draft),
// the server clock and the claimant's own earlier claims. Never a guess about the person. Pure: same input, same output.
// A few flags can also be SAID by the claimant in the "Adapt this screen" quiz (preview only, never saved).

export interface Situation {
  /** Someone was hurt (claim or draft says so, claim still open; or the claimant said so in the quiz). */
  injured: boolean;
  /** The car cannot be driven (claim still open). */
  notDrivable: boolean;
  /** 20:00 to 06:00 Malaysia time, from the server clock. */
  night: boolean;
  /** The police report is not made and is due within DEADLINE_SOON_HOURS. */
  deadlineSoon: boolean;
  /** The claimant has no earlier claims. */
  firstClaim: boolean;
  /** The claim is approved or rejected. */
  closed: boolean;
  /** The officer asked the claimant a question. */
  infoRequested: boolean;
  /** Said in the quiz: "I'm at the roadside". Preview only. */
  atRoadside: boolean;
  /** Said in the quiz: "I'm filling this in for someone else". Preview only. */
  helping: boolean;
}

export const NO_SITUATION: Situation = {
  injured: false, notDrivable: false, night: false, deadlineSoon: false, firstClaim: false, closed: false,
  infoRequested: false, atRoadside: false, helping: false,
};

export const SITUATION_KEYS = Object.keys(NO_SITUATION) as (keyof Situation)[];

/** Things a claimant may SAY about their situation in the quiz. Kept for one preview only. */
export const SITUATION_PREVIEWS = ["roadside", "injured", "helping"] as const;
export type SituationPreview = (typeof SITUATION_PREVIEWS)[number];

export const DEADLINE_SOON_HOURS = 6;
const MYT_OFFSET_HOURS = 8;

/** What is known about an accident before a claim exists (the report draft). */
export interface DraftFacts {
  injured?: boolean;
  drivable?: boolean;
  incidentAt?: string;
  policeReportFiled?: boolean;
}

export function isNightMYT(now: Date): boolean {
  const h = (now.getUTCHours() + MYT_OFFSET_HOURS) % 24;
  return h >= 20 || h < 6;
}

/** How many of this claimant's claims were made before `claim` (0 means it is their first). */
export function earlierClaims(claims: Claim[], claim: Claim): number {
  return claims.filter((c) => c.claimantId === claim.claimantId && c.id !== claim.id && c.createdAt < claim.createdAt).length;
}

const isClaim = (s: Claim | DraftFacts | null): s is Claim => !!s && typeof (s as Claim).status === "string";

export function situationFor(
  subject: Claim | DraftFacts | null,
  now: Date,
  opts: { priorClaims?: number; preview?: readonly SituationPreview[] } = {},
): Situation {
  const preview = new Set(opts.preview ?? []);
  const claim = isClaim(subject) ? subject : null;
  const closed = claim ? claim.status === "approved" || claim.status === "rejected" : false;
  const facts: DraftFacts = subject ?? {};
  const open = !closed;

  let deadlineSoon = false;
  if (open && facts.incidentAt && !facts.policeReportFiled) {
    const left = policeReportDue(new Date(facts.incidentAt)).getTime() - now.getTime();
    deadlineSoon = left > 0 && left <= DEADLINE_SOON_HOURS * HOUR_MS;
  }

  return {
    injured: (open && facts.injured === true) || preview.has("injured"),
    notDrivable: open && facts.drivable === false,
    night: isNightMYT(now),
    deadlineSoon,
    firstClaim: (opts.priorClaims ?? 0) === 0,
    closed,
    infoRequested: claim?.status === "info_requested",
    atRoadside: preview.has("roadside") || preview.has("injured"),
    helping: preview.has("helping"),
  };
}

/** Short words for the AI prompt, e.g. "night, first claim". */
export const SITUATION_WORDS: Record<keyof Situation, string> = {
  injured: "someone was hurt",
  notDrivable: "car cannot be driven",
  night: "late at night",
  deadlineSoon: "police report due within hours",
  firstClaim: "first claim ever",
  closed: "claim is closed",
  infoRequested: "officer asked the claimant a question",
  atRoadside: "claimant is at the roadside now",
  helping: "someone is filling this in for another person",
};

export function describeSituation(s: Situation): string {
  const on = SITUATION_KEYS.filter((k) => s[k]).map((k) => SITUATION_WORDS[k]);
  return on.length ? on.join(", ") : "nothing special";
}
