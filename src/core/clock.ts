/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending)
 */

// Injected clock (D-03). Core functions take `now: Date` and never call Date.now() themselves.

export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

/** For tests: always returns the same instant. */
export function fixedClock(iso: string | Date): Clock {
  const d = new Date(iso);
  return { now: () => new Date(d) };
}

/** For the demo fast-forward: real time plus an offset. */
export function offsetClock(offsetMs: number, base: Clock = systemClock): Clock {
  return { now: () => new Date(base.now().getTime() + offsetMs) };
}

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
