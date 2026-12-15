/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import { DAY_MS, HOUR_MS } from "../../core/clock";

// Small display helpers for the officer screens. Dates are shown in Malaysia time (ASSUMED: all users are in MYT).

const WHEN = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function fmtWhen(iso: string): string {
  return WHEN.format(new Date(iso));
}

/** "3 d 4 h", "5 h 12 min", "12 min". */
export function fmtSpan(ms: number): string {
  const abs = Math.abs(ms);
  const d = Math.floor(abs / DAY_MS);
  const h = Math.floor((abs % DAY_MS) / HOUR_MS);
  const m = Math.floor((abs % HOUR_MS) / 60000);
  return d > 0 ? `${d} d ${h} h` : h > 0 ? `${h} h ${m} min` : `${m} min`;
}

export function fmtAgo(iso: string, now: Date): string {
  const ms = now.getTime() - new Date(iso).getTime();
  return ms < 60000 ? "just now" : `${fmtSpan(ms)} ago`;
}
