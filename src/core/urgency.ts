/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending: weights are ASSUMED A-04)
 */
import { HOUR_MS } from "./clock";
import { policeReportDue } from "./deadlines";
import { waitingOnOfficer } from "./holder";
import type { Status } from "./status";
import type { Claim } from "./types";

// Deterministic urgency score (D-09). The AI hint is shown separately and NEVER feeds into this.
// ASSUMED (A-04): weights are illustrative, from docs/BRIEF.md §5.
export const WEIGHTS = { injured: 50, notDrivable: 20, perHourWaiting: 2, waitingCap: 30, policeSoon: 15, claimantUrgent: 30 } as const;

export interface UrgencyInput {
  status: Status;
  injured: boolean;
  drivable: boolean;
  policeReportFiled: boolean;
  incidentAt: Date;
  /** Time of the last status change. */
  lastChangeAt: Date;
  /** The claimant pressed "super urgent" (D-30). ASSUMED (A-12): worth 30, so alone it is Medium; with any other reason, High. */
  claimantUrgent?: boolean;
}

export interface UrgencyReason {
  code: "injured" | "not_drivable" | "waiting" | "police_deadline" | "claimant_urgent";
  label: string;
  points: number;
}

export interface Urgency {
  score: number;
  reasons: UrgencyReason[];
}

export function urgencyScore(c: UrgencyInput, now: Date): Urgency {
  const reasons: UrgencyReason[] = [];
  if (c.injured) reasons.push({ code: "injured", label: "Someone injured", points: WEIGHTS.injured });
  if (!c.drivable) reasons.push({ code: "not_drivable", label: "Car not drivable", points: WEIGHTS.notDrivable });
  if (c.claimantUrgent && c.status !== "approved" && c.status !== "rejected") {
    reasons.push({ code: "claimant_urgent", label: "Marked super urgent by the claimant", points: WEIGHTS.claimantUrgent });
  }

  if (waitingOnOfficer(c.status)) {
    const hours = Math.max(0, Math.floor((now.getTime() - c.lastChangeAt.getTime()) / HOUR_MS));
    const pts = Math.min(WEIGHTS.waitingCap, hours * WEIGHTS.perHourWaiting);
    if (pts > 0) reasons.push({ code: "waiting", label: `Waiting on us ${hours} h`, points: pts });
  }

  if (!c.policeReportFiled && c.status !== "approved" && c.status !== "rejected") {
    const msLeft = policeReportDue(c.incidentAt).getTime() - now.getTime();
    if (msLeft > 0 && msLeft <= 6 * HOUR_MS) {
      reasons.push({ code: "police_deadline", label: "Police report due within 6 h", points: WEIGHTS.policeSoon });
    }
  }

  return { score: reasons.reduce((s, r) => s + r.points, 0), reasons };
}

// Priority band shown to claimant, officer and manager alike (D-25). One source of truth.
// ASSUMED (A-11): thresholds are illustrative. Injury alone (50) is always High.
export type UrgencyBand = "high" | "medium" | "low";
export const BAND_THRESHOLDS = { high: 50, medium: 20 } as const;
export const BAND_LABEL: Record<UrgencyBand, string> = { high: "High", medium: "Medium", low: "Low" };

export function urgencyBand(score: number): UrgencyBand {
  if (score >= BAND_THRESHOLDS.high) return "high";
  if (score >= BAND_THRESHOLDS.medium) return "medium";
  return "low";
}

/** The claim fields the score reads. The officer queue, the claimant card and the report preview all go through this. */
export type ClaimUrgencyFields = Pick<Claim, "status" | "injured" | "drivable" | "policeReportFiled" | "incidentAt" | "updatedAt"> &
  Partial<Pick<Claim, "claimantUrgent">>;

/** Score, reasons and band for a stored claim. Same inputs as the officer queue, so claimant and officer always agree. */
export function claimUrgency(claim: ClaimUrgencyFields, now: Date): Urgency & { band: UrgencyBand } {
  const u = urgencyScore(
    {
      status: claim.status,
      injured: claim.injured,
      drivable: claim.drivable,
      policeReportFiled: claim.policeReportFiled,
      incidentAt: new Date(claim.incidentAt),
      lastChangeAt: new Date(claim.updatedAt),
      claimantUrgent: claim.claimantUrgent === true,
    },
    now,
  );
  return { ...u, band: urgencyBand(u.score) };
}
