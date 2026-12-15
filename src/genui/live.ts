/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-08, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { z } from "zod";
import { callJsonChain, jsonSchemaOf, untrustedBlock, UNTRUSTED_RULE, type ChainDeps, type ChainSource } from "../ai/providers";
import type { Needs } from "../core/types";
import { CATALOG_IDS, LayoutPlan, MOODS, SLOT_SCHEMAS, type CatalogId, type PersonaKey, type Screen, type ScreenPins } from "./plan";
import { FREE_ICONS, FREE_LIMITS, FREE_NODE_TYPES, FREE_PIN_KEYS, FreeCardForModel } from "./freecard";
import { NO_SITUATION as NO_SIT, describeSituation, type Situation } from "./situation";

// LIVE mode (D-08): OpenRouter Nemotron → Anthropic Haiku → null (caller falls back to the preset). 8 s per hop.
// The model picks and orders vetted components and sets bounded slots. It never writes markup and never
// decides facts: resolvePlan() validates, numberGuard()s and mergePins()es whatever comes back.

/** The same shape as LayoutPlan, but with each component's slots spelled out so the model sees the allowed values. */
// FreeCard uses a flat, compact node shape for the model (freecard.ts); the server validates the strict tree.
const modelSlots = (id: CatalogId): z.ZodType => (id === "FreeCard" ? FreeCardForModel : SLOT_SCHEMAS[id]);
const blockForModel = z.union(
  CATALOG_IDS.map((id) => z.object({ component: z.literal(id), slots: modelSlots(id) })) as unknown as [z.ZodType, ...z.ZodType[]],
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
  const on = [
    needs.bigText && "big text", needs.oneStep && "one step at a time", needs.pictures && "show me pictures", needs.hurry && "I'm in a hurry",
    needs.plainWords && "plain words (short sentences, explain any term)",
  ].filter(Boolean);
  return on.length ? on.join(", ") : "none stated";
}

function trackFacts(sp: ScreenPins): string {
  if (sp.screen !== "track") return "";
  const dl = sp.pins.deadlines.map((d) => `${d.key}${d.done ? " (done)" : d.overdue ? " (overdue)" : ""}`).join(", ") || "none";
  return `Claim status: ${sp.pins.statusLabel}. Waiting on: ${sp.pins.holder.label}. Deadlines that exist: ${dl}.`;
}

const FREECARD_NOTE =
  `- FreeCard: slots {title, nodes}. Your own small card, built ONLY from nodes of type ${FREE_NODE_TYPES.join("|")} ` +
  `(fields: text, items, tone info|warn|success, icon, key, children for callout). At most ${FREE_LIMITS.perPlan} per plan, usually 0 or 1, ` +
  "about 3 to 6 nodes. Use it only for situation help the catalog lacks, e.g. what to do right now at the roadside, or the claim steps " +
  "in plain words for someone helping. Text: short plain sentences, no numbers, money, dates, statuses, promises, links or markup. " +
  `For a fact use {"type":"pin","key":K}, K in ${FREE_PIN_KEYS.join("|")}: code fills it. icon in ${FREE_ICONS.join("|")}.`;

export function buildPlanPrompt(args: { screen: Screen; persona: PersonaKey; needs: Needs; pins: ScreenPins; description?: string; situation?: Situation }) {
  const catalog = CATALOG_IDS.filter((id) => id !== "FreeCard")
    .map((id) => `- ${id}: slots ${JSON.stringify(jsonSchemaOf(SLOT_SCHEMAS[id]).properties)}`)
    .concat(FREECARD_NOTE)
    .join("\n");
  const system = [
    "You arrange the screen of a motor-insurance claims app for one claimant. You choose which vetted components to show, in what order, and set their slots.",
    "Return a LayoutPlan as a single JSON object only. Never write markup, HTML or code. Never state facts, deadlines, money amounts or any number anywhere.",
    "Component catalog (use only these ids, slot values only from the listed options):",
    catalog,
    `BuddyTip.mood is one of: ${MOODS.join(", ")}. BuddyTip.line is the index (0 to 3) of one of your buddyLines.`,
    "buddyLines: 1 to 4 short, warm, plain-English lines for the mascot Nyu. Tone only: no numbers, no dates, no promises about cover, fault or payment.",
    "textScale and pace are overridden by the claimant's stated needs anyway, but set them to match.",
    "Match the arrangement to the stated needs: big text or one-step needs mean fewer blocks, large sizes, gentle tone, pictures on; hurry means compact and short. Plain words: simple short lines, detailed explanations.",
    "PriorityAction: code fills it from the situation (you never write an action); place it first when there is one.",
    "Situation hints: someone hurt → CallMeCard and TowWarning banner near the top, BuddyTip mood sorry. Car not drivable or at the roadside → TowWarning first. Police report due within hours → DeadlineClock police first, tone urgent. Late at night → calm mood, few blocks, short. First claim → RouteExplainer detailed.",
    UNTRUSTED_RULE,
  ].join("\n");
  const user = [
    SCREEN_NOTES[args.screen],
    `Persona (from stated needs only): ${args.persona}. Stated needs: ${describeNeeds(args.needs)}.`,
    `Situation (facts from code): ${describeSituation(args.situation ?? NO_SIT)}.`,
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
  situation?: Situation;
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
