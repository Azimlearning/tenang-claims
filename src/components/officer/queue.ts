/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import { holderFor, type Holder } from "../../core/holder";
import { urgencyScore, type Urgency } from "../../core/urgency";
import { TERMINAL } from "../../core/status";
import type { Claim } from "../../core/types";

// Queue rows: the score comes ONLY from urgencyScore(). The AI hint is carried along for display and is never read here (D-09).

export interface QueueRow {
  claim: Claim;
  urgency: Urgency;
  holder: Holder;
  closed: boolean;
}

export function isClosed(c: Pick<Claim, "status">): boolean {
  return TERMINAL.includes(c.status);
}

export function buildRow(claim: Claim, now: Date): QueueRow {
  const urgency = urgencyScore(
    {
      status: claim.status,
      injured: claim.injured,
      drivable: claim.drivable,
      policeReportFiled: claim.policeReportFiled,
      incidentAt: new Date(claim.incidentAt),
      lastChangeAt: new Date(claim.updatedAt),
    },
    now,
  );
  return { claim, urgency, holder: holderFor(claim.status, claim.assigneeName), closed: isClosed(claim) };
}

/** Open claims: score high → low, then the one waiting longest, then id. Closed claims: most recently changed first. */
export function buildQueue(claims: Claim[], now: Date, tab: "open" | "closed"): QueueRow[] {
  const rows = claims.map((c) => buildRow(c, now)).filter((r) => (tab === "closed" ? r.closed : !r.closed));
  const byTime = (a: QueueRow, b: QueueRow) => new Date(a.claim.updatedAt).getTime() - new Date(b.claim.updatedAt).getTime();
  if (tab === "closed") return rows.sort((a, b) => byTime(b, a) || a.claim.id.localeCompare(b.claim.id));
  return rows.sort((a, b) => b.urgency.score - a.urgency.score || byTime(a, b) || a.claim.id.localeCompare(b.claim.id));
}
