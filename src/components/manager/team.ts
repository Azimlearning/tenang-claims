/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending: 3-day waiting threshold is ASSUMED, same as the officer dashboard)
 */
import { DAY_MS } from "../../core/clock";
import { waitingOnOfficer } from "../../core/holder";
import { buildPins } from "../../core/pins";
import { TERMINAL } from "../../core/status";
import type { Claim, HistoryRow, User } from "../../core/types";
import { urgencyBand, urgencyScore, type UrgencyBand } from "../../core/urgency";

// Pure team numbers for the manager screens. Scores and bands come ONLY from urgencyScore()/urgencyBand();
// deadlines come from buildPins(). No AI, no I/O, "now" is passed in from the store clock.

/** ASSUMED: "waiting too long" = on an officer with no change for more than 3 days (matches the officer dashboard). */
export const WAITING_LIMIT_MS = 3 * DAY_MS;

export type EscalationCode = "high_unassigned" | "waiting_3d" | "deadline_overdue";

export interface Escalation {
  claim: Claim;
  score: number;
  band: UrgencyBand;
  reasons: { code: EscalationCode; label: string }[];
}

export interface OfficerLoad {
  officer: User;
  open: number;
  waitingOver3Days: number;
  overdue: number;
  oldestWaiting: { claimId: string; updatedAt: string } | null;
}

export interface TeamView {
  officers: OfficerLoad[];
  bands: Record<UrgencyBand, number>;
  openCount: number;
  unassigned: number;
  escalations: Escalation[];
}

export function isOpen(c: Pick<Claim, "status">): boolean {
  return !TERMINAL.includes(c.status);
}

function waitedMs(c: Claim, now: Date): number {
  return now.getTime() - new Date(c.updatedAt).getTime();
}

export function buildTeamView(claims: Claim[], officers: User[], now: Date, historyFor: (claimId: string) => HistoryRow[]): TeamView {
  const open = claims.filter(isOpen);
  const info = open.map((c) => {
    const score = urgencyScore(
      {
        status: c.status,
        injured: c.injured,
        drivable: c.drivable,
        policeReportFiled: c.policeReportFiled,
        incidentAt: new Date(c.incidentAt),
        lastChangeAt: new Date(c.updatedAt),
      },
      now,
    ).score;
    const overdueNames = buildPins(c, historyFor(c.id), now)
      .deadlines.filter((d) => d.overdue)
      .map((d) => (d.key === "police" ? "Police report" : d.key === "kfk" ? "Notice" : "Claimant reply"));
    return { c, score, band: urgencyBand(score), overdueNames, waiting: waitingOnOfficer(c.status) && waitedMs(c, now) > WAITING_LIMIT_MS };
  });

  const bands: Record<UrgencyBand, number> = { high: 0, medium: 0, low: 0 };
  for (const i of info) bands[i.band]++;

  const loads: OfficerLoad[] = officers.map((officer) => {
    const mine = info.filter((i) => i.c.assigneeId === officer.id);
    const waitingNow = mine.filter((i) => waitingOnOfficer(i.c.status));
    const oldest = [...waitingNow].sort((a, b) => new Date(a.c.updatedAt).getTime() - new Date(b.c.updatedAt).getTime())[0];
    return {
      officer,
      open: mine.length,
      waitingOver3Days: mine.filter((i) => i.waiting).length,
      overdue: mine.filter((i) => i.overdueNames.length > 0).length,
      oldestWaiting: oldest ? { claimId: oldest.c.id, updatedAt: oldest.c.updatedAt } : null,
    };
  });

  const escalations: Escalation[] = info
    .map((i) => {
      const reasons: Escalation["reasons"] = [];
      if (i.band === "high" && !i.c.assigneeId) reasons.push({ code: "high_unassigned", label: "High urgency, unassigned" });
      if (i.waiting) reasons.push({ code: "waiting_3d", label: "Waiting on us over 3 days" });
      if (i.overdueNames.length > 0) reasons.push({ code: "deadline_overdue", label: `${i.overdueNames.join(", ")} overdue` });
      return { claim: i.c, score: i.score, band: i.band, reasons };
    })
    .filter((e) => e.reasons.length > 0)
    .sort((a, b) => b.score - a.score || new Date(a.claim.updatedAt).getTime() - new Date(b.claim.updatedAt).getTime() || a.claim.id.localeCompare(b.claim.id));

  return {
    officers: loads.sort((a, b) => b.open - a.open || a.officer.name.localeCompare(b.officer.name)),
    bands,
    openCount: open.length,
    unassigned: open.filter((c) => !c.assigneeId).length,
    escalations,
  };
}
