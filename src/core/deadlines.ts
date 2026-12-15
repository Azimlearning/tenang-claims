/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending: confirm ASSUMED rules A-01..A-03)
 */
import { DAY_MS, HOUR_MS } from "./clock";

// All three rules are illustrative for the demo and shown with a footnote in the UI (docs/BRIEF.md §5).

// ASSUMED (A-01): police report due 24 hours after the incident time.
export const POLICE_REPORT_HOURS = 24;
// ASSUMED (A-02): knock-for-knock notice due within 7 working days; weekends skipped, public holidays ignored.
export const KFK_WORKING_DAYS = 7;
// ASSUMED (A-03): claimant has 7 days to answer an info request.
export const INFO_REPLY_DAYS = 7;

// ASSUMED: weekends are judged in Malaysia time (UTC+8), not server time.
const MYT_OFFSET_MS = 8 * HOUR_MS;

export function policeReportDue(incidentAt: Date): Date {
  return new Date(incidentAt.getTime() + POLICE_REPORT_HOURS * HOUR_MS);
}

/**
 * ASSUMED (A-02): counting starts the day after the incident; each Mon–Fri counts as one working day;
 * the deadline is the end of the 7th working day (23:59:59 MYT).
 */
export function kfkNoticeDue(incidentAt: Date): Date {
  // Work in "shifted" time so getUTC* gives Malaysia-local calendar fields.
  const local = new Date(incidentAt.getTime() + MYT_OFFSET_MS);
  const day = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
  let counted = 0;
  while (counted < KFK_WORKING_DAYS) {
    day.setUTCDate(day.getUTCDate() + 1);
    const dow = day.getUTCDay();
    if (dow !== 0 && dow !== 6) counted++;
  }
  // End of that local day, converted back to real UTC.
  return new Date(day.getTime() + DAY_MS - 1000 - MYT_OFFSET_MS);
}

export function infoReplyDue(requestedAt: Date): Date {
  return new Date(requestedAt.getTime() + INFO_REPLY_DAYS * DAY_MS);
}

export interface Countdown {
  msLeft: number;
  overdue: boolean;
  /** Plain words, e.g. "5 h 12 min left" or "overdue by 2 h". */
  text: string;
}

export function countdown(due: Date, now: Date): Countdown {
  const msLeft = due.getTime() - now.getTime();
  const abs = Math.abs(msLeft);
  const d = Math.floor(abs / DAY_MS);
  const h = Math.floor((abs % DAY_MS) / HOUR_MS);
  const m = Math.floor((abs % HOUR_MS) / 60000);
  const span = d > 0 ? `${d} d ${h} h` : h > 0 ? `${h} h ${m} min` : `${m} min`;
  return { msLeft, overdue: msLeft < 0, text: msLeft < 0 ? `overdue by ${span}` : `${span} left` };
}
