/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending)
 */

// Money is integer sen (D-12). Format only at the edge.

export function formatSen(sen: number | null | undefined): string {
  if (sen == null) return "Not given";
  const ringgit = Math.floor(Math.abs(sen) / 100);
  const cents = Math.abs(sen) % 100;
  const sign = sen < 0 ? "-" : "";
  return `${sign}RM ${ringgit.toLocaleString("en-MY")}.${String(cents).padStart(2, "0")}`;
}

/** "1,450.50" or "1450" → 145050. Returns null for empty or invalid input. */
export function parseRinggitToSen(input: string): number | null {
  const clean = input.replace(/rm/gi, "").replace(/[,\s]/g, "");
  if (!clean) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, frac = ""] = clean.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}
