/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */

// Fixed locale + time zone so server and client render the same text (no hydration mismatch).
// ASSUMED: all demo times are shown in Malaysia time.
const TZ = "Asia/Kuala_Lumpur";
const dateTime = new Intl.DateTimeFormat("en-MY", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
const dateOnly = new Intl.DateTimeFormat("en-MY", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });

export const fmtDateTime = (iso: string) => dateTime.format(new Date(iso));
export const fmtDate = (iso: string) => dateOnly.format(new Date(iso));

/** "YYYY-MM-DDTHH:mm" in Malaysia time, for a datetime-local input default. */
export function toLocalInput(d: Date): string {
  const p = new Date(d.getTime() + 8 * 3600_000).toISOString();
  return p.slice(0, 16);
}

/** datetime-local value (read as Malaysia time) → ISO instant. */
export function fromLocalInput(v: string): string {
  return new Date(`${v}:00+08:00`).toISOString();
}
