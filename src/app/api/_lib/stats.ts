/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { DAY_MS } from "@/core/clock";
import { waitingOnOfficer } from "@/core/holder";
import { STATUSES, TERMINAL, type Status } from "@/core/status";
import type { Claim, User } from "@/core/types";

// Dashboard numbers (brief §1 bonus): open claims, claims waiting over 3 days, who has the most work.
// Pure, so it is unit-tested; /api/stats and the officer dashboard page both call it.

export interface Stats {
  open: number;
  /** Open claims waiting on an officer whose last change was more than 3 days ago. */
  waitingOver3Days: number;
  unassigned: number;
  byStatus: Record<Status, number>;
  workload: { officerId: string; officer: string; open: number }[];
  /** Claims flagged as possible duplicates (same plate + same incident date). */
  duplicates: number;
}

export function computeStats(claims: Claim[], officers: User[], now: Date): Stats {
  const open = claims.filter((c) => !TERMINAL.includes(c.status));
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, claims.filter((c) => c.status === s).length])) as Record<Status, number>;
  return {
    open: open.length,
    waitingOver3Days: open.filter((c) => waitingOnOfficer(c.status) && now.getTime() - new Date(c.updatedAt).getTime() > 3 * DAY_MS).length,
    unassigned: open.filter((c) => !c.assigneeId).length,
    byStatus,
    workload: officers
      .filter((o) => o.role === "officer")
      .map((o) => ({ officerId: o.id, officer: o.name, open: open.filter((c) => c.assigneeId === o.id).length }))
      .sort((a, b) => b.open - a.open || a.officer.localeCompare(b.officer)),
    duplicates: claims.filter((c) => c.duplicateOf).length,
  };
}
