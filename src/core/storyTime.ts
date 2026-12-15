/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-21
 * Human review: — — (pending)
 */

// "Tell your story" (D-35): turn a spoken time like "yesterday 9pm" or "this morning around 8" into an instant, in code.
// Pure: "now" is passed in (from store.clock().now()), never read here. All wall-clock words are Malaysia time (UTC+8).
// ASSUMED: "this morning" with no hour means about 8 am, "afternoon" 2 pm, "evening" 6 pm, "night" 9 pm. Those are flagged approximate.

const MYT_MS = 8 * 3600_000;
const DAY_MS = 24 * 3600_000;
export const MAX_AGE_DAYS = 30;

export interface StoryTime {
  at: Date;
  /** True when the hour was guessed from a word like "this morning". The form then asks the claimant to check it. */
  approximate: boolean;
  /** The words that produced it, for display. */
  matched: string;
}

const NUMBER_WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const num = (s: string): number => NUMBER_WORDS[s.toLowerCase()] ?? Number(s);

type Period = "am" | "pm" | null;

/** Wall-clock time in Malaysia → instant. dayOffset counts days back from "today in Malaysia". */
function mytInstant(now: Date, dayOffset: number, hour: number, minute: number): Date {
  const m = new Date(now.getTime() + MYT_MS);
  return new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), m.getUTCDate() + dayOffset, hour, minute) - MYT_MS);
}

/** Accept a model-supplied or code-resolved instant only if it is not in the future and not older than 30 days. */
export function plausibleIncidentTime(d: Date, now: Date): boolean {
  const t = d.getTime();
  return Number.isFinite(t) && t <= now.getTime() && t >= now.getTime() - MAX_AGE_DAYS * DAY_MS;
}

/** Find an hour in the text: "9pm", "9:30 pm", "21:15", or "at/around 8". hour is 0-23 when `period` is known. */
function findClock(text: string): { hour: number; minute: number; explicit24: boolean; period: Period; matched: string } | null {
  let m = text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)(?![a-z])/i);
  if (m) {
    const h = Number(m[1]);
    if (h < 1 || h > 12) return null;
    const pm = m[3].toLowerCase().startsWith("p");
    return { hour: (h % 12) + (pm ? 12 : 0), minute: Number(m[2] ?? 0), explicit24: true, period: pm ? "pm" : "am", matched: m[0].trim() };
  }
  m = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b(?!\s*(?:a\.?m|p\.?m))/i);
  if (m) return { hour: Number(m[1]), minute: Number(m[2]), explicit24: Number(m[1]) > 12 || Number(m[1]) === 0, period: null, matched: m[0] };
  m = text.match(/\b(?:at|around|about|approx(?:imately)?\.?|since)\s+(\d{1,2})(?![\d:.]\d)(?:\s*o'?clock)?(?!\s*(?:km|cars?|people|persons?|minutes?|mins?|hours?|hrs?|days?|times?|metres?|meters?))/i);
  if (m) {
    const h = Number(m[1]);
    if (h < 1 || h > 23) return null;
    return { hour: h, minute: 0, explicit24: h > 12, period: null, matched: m[0].trim() };
  }
  return null;
}

/**
 * Resolve a relative or clock time in free text. Returns null when there is nothing to resolve, or the
 * result would be in the future (never guess forwards). The caller still applies plausibleIncidentTime.
 */
export function resolveStoryTime(text: string, now: Date): StoryTime | null {
  const s = text.toLowerCase();

  // "20 minutes ago", "an hour ago", "half an hour ago", "just now"
  let m = s.match(/\bhalf an hour ago\b/);
  if (m) return { at: new Date(now.getTime() - 30 * 60_000), approximate: true, matched: m[0] };
  m = s.match(/\b(\d{1,2}|an?|one|two|three|four|five|six)\s+(hours?|hrs?|minutes?|mins?)\s+ago\b/);
  if (m) {
    const n = num(m[1]);
    const ms = /^h/.test(m[2]) ? n * 3600_000 : n * 60_000;
    return { at: new Date(now.getTime() - ms), approximate: true, matched: m[0] };
  }
  m = s.match(/\b(just now|a moment ago|a few minutes ago)\b/);
  if (m) return { at: new Date(now.getTime() - 5 * 60_000), approximate: true, matched: m[0] };

  // Which day?
  let dayOffset: number | null = null;
  const words: string[] = [];
  let lastNight = false;
  m = s.match(/\b(\d{1,2}|two|three|four|five|six|seven)\s+days\s+ago\b/);
  if (m) { dayOffset = -num(m[1]); words.push(m[0]); }
  else if ((m = s.match(/\bday before yesterday\b/))) { dayOffset = -2; words.push(m[0]); }
  else if ((m = s.match(/\byesterday\b/))) { dayOffset = -1; words.push(m[0]); }
  else if ((m = s.match(/\blast night\b/))) { dayOffset = -1; lastNight = true; words.push(m[0]); }
  else if ((m = s.match(/\b(today|tonight|this morning|this afternoon|this evening)\b/))) { dayOffset = 0; words.push(m[0]); }

  // Which part of the day?
  type Part = "morning" | "afternoon" | "evening" | "night";
  const pm = s.match(/\b(morning|afternoon|evening|tonight|night)\b/);
  const part: Part | null = pm ? (pm[1] === "tonight" ? "night" : (pm[1] as Part)) : null;
  if (pm && !words.some((w) => w.includes(pm[1]))) words.push(pm[0]);

  const clock = findClock(s);
  if (dayOffset === null && !clock && !part) return null;
  if (dayOffset === null && !clock) return null; // "in the morning" alone says nothing about the day

  let hour: number;
  let minute = 0;
  let approximate = false;

  if (clock) {
    minute = clock.minute;
    words.push(clock.matched);
    let h = clock.hour;
    if (!clock.explicit24) {
      // Bare "8" or "8:30": decide am or pm from the part of the day, else from what is already in the past.
      const h12 = h % 12;
      const pmWord = part === "afternoon" || part === "evening" || part === "night";
      if (part === "morning") h = h12;
      else if (pmWord) h = part === "night" && (h12 === 12 || h12 < 6) ? h12 : h12 + 12;
      else {
        const day = dayOffset ?? 0;
        const candidates = [h12, h12 + 12].filter((c) => mytInstant(now, day, c, minute).getTime() <= now.getTime());
        if (!candidates.length) return null;
        h = candidates[candidates.length - 1];
        approximate = true; // am/pm was a guess
      }
    }
    hour = h;
  } else {
    approximate = true;
    hour = part === "morning" ? 8 : part === "afternoon" ? 14 : part === "evening" ? 18 : part === "night" ? 21 : 12;
  }

  let day = dayOffset ?? 0;
  // "last night at 1" means the small hours of today, not yesterday.
  if (lastNight && hour < 6) day = 0;
  const at = mytInstant(now, day, hour, minute);
  if (at.getTime() > now.getTime()) return null;
  return { at, approximate, matched: words.join(" ") };
}
