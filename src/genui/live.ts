/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-08
 * Human review: — — (pending)
 */
import { z } from "zod";
import { callJsonChain, jsonSchemaOf, untrustedBlock, UNTRUSTED_RULE, type ChainDeps, type ChainSource } from "../ai/providers";
import type { Needs } from "../core/types";
import { CATALOG_IDS, LayoutPlan, MOODS, SLOT_SCHEMAS, type PersonaKey, type Screen, type ScreenPins } from "./plan";

// LIVE mode (D-08): OpenRouter Nemotron → Anthropic Haiku → null (caller falls back to the preset). 8 s per hop.
// The model picks and orders vetted components and sets bounded slots. It never writes markup and never
// decides facts: resolvePlan() validates, numberGuard()s and mergePins()es whatever comes back.

/** The same shape as LayoutPlan, but with each component's slots spelled out so the model sees the allowed values. */
const blockForModel = z.discriminatedUnion(
  "component",
  CATALOG_IDS.map((id) => z.object({ component: z.literal(id), slots: SLOT_SCHEMAS[id] })) as unknown as [z.ZodObject<{ component: z.ZodLiteral<string>; slots: z.ZodType }>],
);
const PlanForModel = z.object({
  textScale: z.enum(["normal", "large"]),
  pace: z.enum(["one-step", "compact"]),
  blocks: z.array(blockForModel).min(1).max(8),
  buddyLines: z.array(z.string().max(140)).max(4),
});
export const PLAN_JSON_SCHEMA = jsonSchemaOf(PlanForModel);

const SCREEN_NOTES: Record<Screen, string> = {
  report: "Screen: REPORT. The claimant is reporting a motor accident. No claim exists yet, so do not use ClaimTracker or HolderBadge. Use StepCard (one question at a time) or CompactForm (all fields at once), not both.",
  track: "Screen: TRACK. The claimant is following an existing claim. Do not use StepCard or CompactForm. Use ClaimTracker and HolderBadge. Only add a DeadlineClock for a deadline listed below.",
};

export function describeNeeds(needs: Needs): string {
  const on = [needs.bigText && "big text", needs.oneStep && "one step at a time", needs.pictures && "show me pictures", needs.hurry && "I'm in a hurry"].filter(Boolean);
  return on.length ? on.join(", ") : "none stated";
}

function trackFacts(sp: ScreenPins): string {
  if (sp.screen !== "track") return "";
  const dl = sp.pins.deadlines.map((d) => `${d.key}${d.done ? " (done)" : d.overdue ? " (overdue)" : ""}`).join(", ") || "none";
  return `Claim status: ${sp.pins.statusLabel}. Waiting on: ${sp.pins.holder.label}. Deadlines that exist: ${dl}.`;
}

export function buildPlanPrompt(args: { screen: Screen; persona: PersonaKey; needs: Needs; pins: ScreenPins; description?: string }) {
  const catalog = CATALOG_IDS.map((id) => `- ${id}: slots ${JSON.stringify(jsonSchemaOf(SLOT_SCHEMAS[id]).properties)}`).join("\n");
  const system = [
    "You arrange the screen of a motor-insurance claims app for one claimant. You choose which vetted components to show, in what order, and set their slots.",
    "Return a LayoutPlan as a single JSON object only. Never write markup, HTML or code. Never state facts, deadlines, money amounts or any number anywhere.",
    "Component catalog (use only these ids, slot values only from the listed options):",
    catalog,
    `BuddyTip.mood is one of: ${MOODS.join(", ")}. BuddyTip.line is the index (0 to 3) of one of your buddyLines.`,
    "buddyLines: 1 to 4 short, warm, plain-English lines for the mascot Nyu. Tone only: no numbers, no dates, no promises about cover, fault or payment.",
    "textScale and pace are overridden by the claimant's stated needs anyway, but set them to match.",
    "Match the arrangement to the stated needs: big text or one-step needs mean fewer blocks, large sizes, gentle tone, pictures on; hurry means compact and short.",
    UNTRUSTED_RULE,
  ].join("\n");
  const user = [
    SCREEN_NOTES[args.screen],
    `Persona (from stated needs only): ${args.persona}. Stated needs: ${describeNeeds(args.needs)}.`,
    trackFacts(args.pins),
    args.description ? `Claimant's own description of the accident:\n${untrustedBlock(args.description)}` : "",
  ].filter(Boolean).join("\n");
  return { system, user };
}

export interface LivePlanArgs {
  screen: Screen;
  persona: PersonaKey;
  needs: Needs;
  pins: ScreenPins;
  description?: string;
}

/** Returns the raw plan object (resolvePlan validates it again) or null. Never throws. `deps` is for tests. */
export async function livePlan(args: LivePlanArgs, deps?: ChainDeps): Promise<unknown | null> {
  const res = await livePlanWithSource(args, deps);
  return res ? res.plan : null;
}

/** Same as livePlan but also says which provider answered (used by scripts/record-replay). */
export async function livePlanWithSource(args: LivePlanArgs, deps?: ChainDeps): Promise<{ plan: LayoutPlan; source: ChainSource } | null> {
  try {
    const { system, user } = buildPlanPrompt(args);
    const res = await callJsonChain({ system, user, schema: LayoutPlan, jsonSchema: PLAN_JSON_SCHEMA, toolName: "layout_plan" }, deps);
    return res ? { plan: res.data, source: res.source } : null;
  } catch {
    return null;
  }
}
