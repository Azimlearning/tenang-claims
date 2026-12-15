/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import type { Needs } from "../../core/types";

// The stated needs. Personas come from these, never from age (D-10).
export const NEED_OPTIONS: { key: keyof Needs; label: string; hint: string }[] = [
  { key: "bigText", label: "Big text", hint: "Larger letters and buttons everywhere." },
  { key: "pictures", label: "Show me pictures", hint: "Pictures and icons next to the choices." },
  { key: "oneStep", label: "Guide me one step at a time", hint: "One question per screen, with Nyu to keep you company." },
  { key: "hurry", label: "I'm in a hurry", hint: "Everything on one short screen." },
  { key: "plainWords", label: "Plain words, please", hint: "Short sentences and everyday words. Terms are explained." },
];

/** Turning one of these on switches the other off. */
export function toggleNeed(n: Needs, key: keyof Needs): Needs {
  const next = { ...n, [key]: !n[key] };
  if (next[key] && key === "oneStep") next.hurry = false;
  if (next[key] && key === "hurry") next.oneStep = false;
  return next;
}

export function needChips(needs: Needs): string[] {
  return NEED_OPTIONS.filter((o) => needs[o.key]).map((o) => o.label);
}
