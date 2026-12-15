/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import { DAY_MS } from "../../core/clock";
import { waitingOnOfficer } from "../../core/holder";
import { STATUSES, TERMINAL, type Status } from "../../core/status";
import type { Claim, User } from "../../core/types";

// Mirrors the GET /api/stats contract: {open, waitingOver3Days, byStatus, workload:[{officer, open}], duplicates}.
// Pure: pass the store clock's `now`.

export interface Stats {
  open: number;
  waitingOver3Days: number;
  byStatus: Record<Status, number>;
  workload: { officer: string; open: number }[];
  duplicates: number;
}

export function computeStats(claims: Claim[], officers: Pick<User, "id" | "name">[], now: Date): Stats {
  const open = claims.filter((c) => !TERMINAL.includes(c.status));
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, claims.filter((c) => c.status === s).length])) as Record<Status, number>;
  return {
    open: open.length,
    // Waiting on an officer AND no change for more than 3 days.
    waitingOver3Days: open.filter((c) => waitingOnOfficer(c.status) && now.getTime() - new Date(c.updatedAt).getTime() > 3 * DAY_MS).length,
    byStatus,
    workload: officers
      .map((o) => ({ officer: o.name, open: open.filter((c) => c.assigneeId === o.id).length }))
      .sort((a, b) => b.open - a.open || a.officer.localeCompare(b.officer)),
    duplicates: claims.filter((c) => c.duplicateOf).length,
  };
}
