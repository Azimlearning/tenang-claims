/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import type { RenderPlan } from "../../genui/plan";

// Reads the PINNED slot values out of two resolved plans and compares them (the "same for both personas" check).
// Tone-only slots (BuddyTip text, layout choices) are deliberately not compared: those are allowed to differ.

const FACT_NAME: Record<string, string> = { ClaimTracker: "tracker", HolderBadge: "holder", TowWarning: "tow", RouteExplainer: "rules", CallMeCard: "call" };
const PINNED_KEYS: Record<string, string[]> = {
  ClaimTracker: ["steps", "history", "statusLabel"],
  HolderBadge: ["holder", "dueAt"],
  DeadlineClock: ["ruleText", "dueAt", "countdown", "overdue", "done", "footnote"],
  TowWarning: ["title", "body"],
  RouteExplainer: ["rules", "legal"],
  CallMeCard: ["phone"],
};

/** fact key → canonical JSON of its pinned values. e.g. "holder", "deadline.police", "tracker". */
export function pinnedFacts(plan: RenderPlan): Map<string, string> {
  const facts = new Map<string, string>();
  for (const b of plan.blocks) {
    const keys = PINNED_KEYS[b.component];
    if (!keys) continue;
    const name = b.component === "DeadlineClock" ? `deadline.${String(b.slots.which)}` : FACT_NAME[b.component];
    if (!facts.has(name)) facts.set(name, JSON.stringify(keys.map((k) => b.slots[k] ?? null)));
  }
  return facts;
}

export type Agreement = "same" | "same-left-only" | "same-right-only" | "different" | "neither";

/** Compare one fact across the two plans. "different" must never happen: mergePins writes the same pins into both. */
export function compareFact(left: Map<string, string>, right: Map<string, string>, key: string): Agreement {
  const l = left.get(key);
  const r = right.get(key);
  if (l === undefined && r === undefined) return "neither";
  if (l === undefined) return "same-right-only";
  if (r === undefined) return "same-left-only";
  return l === r ? "same" : "different";
}

/** The same check across any number of screens: every screen that shows the fact must show the same value. */
export function agreeAll(maps: Map<string, string>[], key: string): { same: boolean; shownIn: number } {
  const values = maps.map((m) => m.get(key)).filter((v): v is string => v !== undefined);
  return { same: values.every((v) => v === values[0]), shownIn: values.length };
}
