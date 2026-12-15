/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import type { Needs } from "../../core/types";

// The four stated needs. Personas come from these, never from age (D-10).
export const NEED_OPTIONS: { key: keyof Needs; label: string; hint: string }[] = [
  { key: "bigText", label: "Big text", hint: "Larger letters and buttons everywhere." },
  { key: "pictures", label: "Show me pictures", hint: "Pictures and icons next to the choices." },
  { key: "oneStep", label: "Guide me one step at a time", hint: "One question per screen, with Nyu to keep you company." },
  { key: "hurry", label: "I'm in a hurry", hint: "Everything on one short screen." },
];

export function needChips(needs: Needs): string[] {
  return NEED_OPTIONS.filter((o) => needs[o.key]).map((o) => o.label);
}
