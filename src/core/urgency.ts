/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending: weights are ASSUMED A-04)
 */
import { HOUR_MS } from "./clock";
import { policeReportDue } from "./deadlines";
import { waitingOnOfficer } from "./holder";
import type { Status } from "./status";

// Deterministic urgency score (D-09). The AI hint is shown separately and NEVER feeds into this.
// ASSUMED (A-04): weights are illustrative, from docs/BRIEF.md §5.
export const WEIGHTS = { injured: 50, notDrivable: 20, perHourWaiting: 2, waitingCap: 30, policeSoon: 15 } as const;

export interface UrgencyInput {
  status: Status;
  injured: boolean;
  drivable: boolean;
  policeReportFiled: boolean;
  incidentAt: Date;
  /** Time of the last status change. */
  lastChangeAt: Date;
}

export interface UrgencyReason {
  code: "injured" | "not_drivable" | "waiting" | "police_deadline";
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
