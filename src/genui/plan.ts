/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-05, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { z } from "zod";
import { extractNumbers, type Pins } from "../core/pins";
import { EMERGENCY_NUMBER, t, type TextKey } from "../i18n/en";
import { type Line, type Needs } from "../core/types";
import { DEMO_PHONE, FREE_LIMITS, FreeCardSlots, factWords, freeCardTexts, resolveFreeNodes, type PinSource } from "./freecard";
import type { Situation } from "./situation";

// SLOTS + PINS (D-06). The model returns a LayoutPlan: which vetted components, in what order, with
// bounded slot values. It never writes markup and never decides facts. mergePins() overwrites every
// pinned field; numberGuard() rejects model text with numbers that are not in the pins.

export const CATALOG_IDS = [
  "StepCard", "CompactForm", "ClaimTracker", "HolderBadge", "DeadlineClock", "TowWarning", "BuddyTip",
  "PhotoChecklist", "RouteExplainer", "CallMeCard", "PriorityAction", "FreeCard",
] as const;
export type CatalogId = (typeof CATALOG_IDS)[number];

export const MOODS = ["calm", "thinking", "alert", "celebrate", "sorry"] as const;
export type Mood = (typeof MOODS)[number];

/** Report-form fields. Which are required is pinned in code, not chosen by the model. */
export const FIELD_IDS = ["what", "when", "where", "plate", "address", "injured", "drivable", "police", "description", "estimate", "photo"] as const;
export type FieldId = (typeof FIELD_IDS)[number];
/** Car claims (the original P1 list, unchanged). */
export const REQUIRED_FIELDS: FieldId[] = ["what", "when", "where", "plate", "injured", "drivable", "description"];
/** Home claims (D-30): no plate and no drivable question; the address replaces the plate. */
export const REQUIRED_HOME_FIELDS: FieldId[] = ["what", "when", "where", "address", "injured", "description"];
/** Fields that belong to each line. Anything else is dropped from the form, even if the model asks for it. */
export const CAR_FIELDS: FieldId[] = FIELD_IDS.filter((f) => f !== "address");
export const HOME_FIELDS: FieldId[] = FIELD_IDS.filter((f) => f !== "plate" && f !== "drivable");

// Slot schemas: everything the model may set. Unknown keys are stripped (z.object default).
export const SLOT_SCHEMAS = {
  StepCard: z.object({
    helperTone: z.enum(["gentle", "plain"]).default("plain"),
    picture: z.boolean().default(false),
    explainDepth: z.enum(["short", "detailed"]).default("short"),
  }),
  CompactForm: z.object({
    grouping: z.enum(["single", "two-column"]).default("single"),
    fieldOrder: z.array(z.enum(FIELD_IDS)).max(FIELD_IDS.length).default([...FIELD_IDS]),
  }),
  ClaimTracker: z.object({ density: z.enum(["dots", "timeline"]).default("timeline") }),
  HolderBadge: z.object({ size: z.enum(["normal", "large"]).default("normal"), emphasis: z.enum(["calm", "strong"]).default("calm") }),
  DeadlineClock: z.object({
    which: z.enum(["police", "kfk", "reply"]).default("police"),
    tone: z.enum(["calm", "urgent"]).default("calm"),
    size: z.enum(["normal", "large"]).default("normal"),
  }),
  TowWarning: z.object({ prominence: z.enum(["banner", "card"]).default("card") }),
  BuddyTip: z.object({ mood: z.enum(MOODS).default("calm"), line: z.number().int().min(0).max(3).default(0) }),
  PhotoChecklist: z.object({ pictureHints: z.boolean().default(true) }),
  RouteExplainer: z.object({ depth: z.enum(["short", "detailed"]).default("short") }),
  CallMeCard: z.object({ show: z.boolean().default(true) }),
  // The action itself (what, where it links) is chosen by code from the situation; the model only places and sizes it.
  PriorityAction: z.object({ size: z.enum(["normal", "large"]).default("normal") }),
  // Free generation from safe primitives (freecard.ts). Validated per card: a bad card is dropped, not the plan.
  FreeCard: FreeCardSlots,
} satisfies Record<CatalogId, z.ZodType>;

export type Slots<C extends CatalogId> = z.infer<(typeof SLOT_SCHEMAS)[C]>;

// HUMAN-OVERRIDE: brief's LayoutPlan had language: en|ms → removed; app is English only (journal #J-04).
export const LayoutPlan = z.object({
  textScale: z.enum(["normal", "large"]),
  pace: z.enum(["one-step", "compact"]),
  blocks: z.array(z.object({ component: z.enum(CATALOG_IDS), slots: z.unknown() })).min(1).max(8),
  buddyLines: z.array(z.string().max(140)).max(4), // tone only; numberGuard applies
});
export type LayoutPlan = z.infer<typeof LayoutPlan>;

export type Screen = "report" | "track";

/** Pins for the report screen (no claim exists yet). */
export interface ReportPins {
  line: Line;
  requiredFields: FieldId[];
  /** Fields this line uses. The model may reorder them, never add others. */
  applicableFields: FieldId[];
  rules: { key: TextKey; text: string }[];
  /** Car claims only. Null for home claims. */
  towWarning: { title: string; body: string } | null;
  legal: string[];
  photoAngles: string[];
  numbers: string[];
}

export const HOME_PHOTO_ANGLES = ["Front door or entrance", "Damaged window or lock", "Damaged area close-up", "Items lost or damaged", "The scene"];

export function buildReportPins(line: Line = "vehicle"): ReportPins {
  const legal = [t("legal.noPromise"), t("rule.footnote")];
  if (line === "property") {
    const rules = (["rule.home.police", "rule.home.fire", "rule.home.water"] as TextKey[]).map((key) => ({ key, text: t(key) }));
    const numbers = [...new Set([...rules.map((r) => r.text), ...legal].flatMap(extractNumbers))];
    return { line, requiredFields: [...REQUIRED_HOME_FIELDS], applicableFields: [...HOME_FIELDS], rules, towWarning: null, legal, photoAngles: HOME_PHOTO_ANGLES, numbers };
  }
  const rules = (["rule.police", "rule.kfk"] as TextKey[]).map((key) => ({ key, text: t(key) }));
  const towWarning = { title: t("tow.title"), body: t("tow.body") };
  const numbers = [...new Set([...rules.map((r) => r.text), ...legal, towWarning.body].flatMap(extractNumbers))];
  return { line, requiredFields: [...REQUIRED_FIELDS], applicableFields: [...CAR_FIELDS], rules, towWarning, legal, photoAngles: PHOTO_ANGLES, numbers };
}

export type ScreenPins = { screen: "report"; pins: ReportPins } | { screen: "track"; pins: Pins };

export const PHOTO_ANGLES = ["Front", "Back", "Damaged side close-up", "Number plate", "The scene"];

// ---------------------------------------------------------------- number guard

export interface GuardResult {
  ok: boolean;
  /** Number tokens the model added that are not in the pins, e.g. "3 days", "50,000". */
  extra: string[];
  /** Required numbers missing from the text. */
  missing: string[];
}

const NUM_WITH_UNIT = /\d[\d,]*(?:\.\d+)?(?:\s?(?:days?|hours?|hrs?|h|working days?|%))?/gi;

/**
 * Every number in model-written text must already be in the pins (adapted from our earlier
 * Plant Load Radar writer guard, credited in README). `required` numbers must appear.
 */
export function numberGuard(texts: string[], allowed: string[], required: string[] = []): GuardResult {
  const allow = new Set(allowed.map((n) => n.replace(/,/g, "")));
  const extra: string[] = [];
  const seen = new Set<string>();
  for (const text of texts) {
    for (const token of text.match(NUM_WITH_UNIT) ?? []) {
      const n = extractNumbers(token)[0];
      seen.add(n);
      if (!allow.has(n)) extra.push(token.trim());
    }
  }
  const missing = required.map((n) => n.replace(/,/g, "")).filter((n) => !seen.has(n));
  return { ok: extra.length === 0 && missing.length === 0, extra: [...new Set(extra)], missing };
}

// ---------------------------------------------------------------- merge pins

export interface RenderBlock {
  component: CatalogId;
  // Slots after validation, with pinned fields written over them.
  slots: Record<string, unknown>;
}

export interface RenderPlan {
  textScale: "normal" | "large";
  pace: "one-step" | "compact";
  blocks: RenderBlock[];
  buddyLines: string[];
  /** FreeCards that were dropped (bad shape, a blocked number, a fact word, over the limit). The rest of the plan stays. */
  dropped?: DroppedCard[];
}

export interface DroppedCard {
  title: string;
  reason: string;
  /** Number tokens or fact words the guard blocked, e.g. "50,000". */
  blocked: string[];
}

// ---------------------------------------------------------------- priority action (code picks it, J-17)

export interface PriorityActionPin {
  kind: "emergency" | "policeReport" | "reply";
  title: string;
  body: string;
  cta: string;
  href: string;
  urgent: boolean;
  /** Pinned countdown for the police report, when there is one. */
  countdown: string | null;
}

/**
 * The one action that should come first, from the situation (facts in code). Never from the model.
 * Order: someone hurt at the scene → police report due within hours → the officer asked a question.
 */
export function priorityActionFor(situation: Situation | undefined, sp: ScreenPins): PriorityActionPin | null {
  if (!situation || situation.closed) return null;
  if (situation.injured && (sp.screen === "report" || situation.atRoadside)) {
    return { kind: "emergency", title: t("action.emergency.title"), body: t("action.emergency.body"), cta: t("action.emergency.cta"), href: `tel:${EMERGENCY_NUMBER}`, urgent: true, countdown: null };
  }
  if (sp.screen !== "track") return null;
  if (situation.deadlineSoon) {
    const d = sp.pins.deadlines.find((x) => x.key === "police");
    if (d && !d.done) return { kind: "policeReport", title: t("action.police.title"), body: t("action.police.body"), cta: t("action.police.cta"), href: "#claim-actions", urgent: true, countdown: d.countdown };
  }
  if (situation.infoRequested) {
    return { kind: "reply", title: t("action.reply.title"), body: t("action.reply.body"), cta: t("action.reply.cta"), href: "#claim-actions", urgent: false, countdown: null };
  }
  return null;
}

const pinSource = (sp: ScreenPins): PinSource => (sp.screen === "report" ? { screen: "report", ...sp.pins } : { screen: "track", ...sp.pins });

/** Validate one FreeCard, guard its text, fill its pins. Returns the render slots, or why it was dropped. */
export function checkFreeCard(raw: unknown, sp: ScreenPins): { ok: true; slots: Record<string, unknown> } | { ok: false; dropped: DroppedCard } {
  const title = raw && typeof raw === "object" && typeof (raw as { title?: unknown }).title === "string" ? String((raw as { title: string }).title).slice(0, 60) : "Untitled card";
  const parsed = FreeCardSlots.safeParse(raw ?? {});
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, dropped: { title, reason: `bad shape: ${i?.path.join(".") || "card"} ${i?.message ?? ""}`.trim(), blocked: [] } };
  }
  const texts = freeCardTexts(parsed.data);
  const guard = numberGuard(texts, sp.pins.numbers);
  if (!guard.ok) return { ok: false, dropped: { title, reason: `number guard blocked: ${guard.extra.join(", ")}`, blocked: guard.extra } };
  const words = factWords(texts);
  if (words.length) return { ok: false, dropped: { title, reason: `fact words only a pin may say: ${words.join(", ")}`, blocked: words } };
  return { ok: true, slots: { title: parsed.data.title, nodes: resolveFreeNodes(parsed.data.nodes, pinSource(sp)) } };
}

function pinnedFor(component: CatalogId, sp: ScreenPins, buddyLines: string[], slots: Record<string, unknown>): Record<string, unknown> | null {
  if (sp.screen === "report") {
    const p = sp.pins;
    switch (component) {
      case "StepCard":
      case "CompactForm":
        return { requiredFields: p.requiredFields, legal: p.legal };
      case "TowWarning":
        return p.towWarning ? { title: p.towWarning.title, body: p.towWarning.body } : null; // no tow warning on home claims
      case "DeadlineClock": {
        const rule = p.rules.find((r) => r.key === (slots.which === "kfk" ? "rule.kfk" : "rule.police")) ?? p.rules[0];
        return { ruleText: rule.text, dueAt: null, countdown: null, overdue: false, done: false, footnote: t("rule.footnote") };
      }
      case "BuddyTip":
        return { text: buddyLines[Number(slots.line) || 0] ?? null };
      case "PhotoChecklist":
        return { angles: p.photoAngles };
      case "RouteExplainer":
        return { rules: p.rules.map((r) => r.text) };
      case "CallMeCard":
        return { phone: DEMO_PHONE };
      default:
        return null; // ClaimTracker / HolderBadge make no sense before a claim exists
    }
  }
  const p = sp.pins;
  switch (component) {
    case "ClaimTracker":
      return { steps: p.steps, history: p.history, statusLabel: p.statusLabel };
    case "HolderBadge":
      return { holder: p.holder, dueAt: p.holderDueAt };
    case "DeadlineClock": {
      const d = p.deadlines.find((x) => x.key === slots.which);
      if (!d) return null; // e.g. no reply deadline unless the claim is waiting on the claimant
      return { ruleText: d.ruleText, dueAt: d.dueAt, countdown: d.countdown, overdue: d.overdue, done: d.done, footnote: t("rule.footnote") };
    }
    case "TowWarning":
      return p.towWarning ? { title: p.towWarning.title, body: p.towWarning.body } : null;
    case "BuddyTip":
      return { text: buddyLines[Number(slots.line) || 0] ?? null };
    case "PhotoChecklist":
      return { angles: sp.pins.line === "property" ? HOME_PHOTO_ANGLES : PHOTO_ANGLES };
    case "RouteExplainer":
      return { rules: p.deadlines.map((d) => d.ruleText), legal: p.legal };
    case "CallMeCard":
      return { phone: DEMO_PHONE };
    default:
      return null; // StepCard / CompactForm belong to the report screen
  }
}

/**
 * Validate each block's slots, then write the pinned facts OVER them.
 * Text scale and pace come from the claimant's stated needs, so the model cannot shrink text
 * for someone who asked for big text. ASSUMED: needs win over the plan for these two fields.
 */
export function mergePins(plan: LayoutPlan, sp: ScreenPins, needs: Needs, situation?: Situation): RenderPlan {
  const blocks: RenderBlock[] = [];
  const dropped: DroppedCard[] = [];
  const action = priorityActionFor(situation, sp);
  for (const b of plan.blocks) {
    if (b.component === "FreeCard") {
      if (blocks.filter((x) => x.component === "FreeCard").length >= FREE_LIMITS.perPlan) {
        dropped.push({ title: String((b.slots as { title?: unknown })?.title ?? "Untitled card").slice(0, 60), reason: `more than ${FREE_LIMITS.perPlan} free cards`, blocked: [] });
        continue;
      }
      const r = checkFreeCard(b.slots, sp);
      if (r.ok) blocks.push({ component: "FreeCard", slots: r.slots });
      else dropped.push(r.dropped);
      continue;
    }
    if (b.component === "PriorityAction") {
      const parsed = SLOT_SCHEMAS.PriorityAction.safeParse(b.slots ?? {});
      if (!parsed.success) throw new Error(`Bad slots for PriorityAction: ${parsed.error.issues[0]?.message}`);
      if (action && !blocks.some((x) => x.component === "PriorityAction")) blocks.push({ component: "PriorityAction", slots: { ...parsed.data, action } });
      continue; // no action in this situation (or a second copy): nothing to show
    }
    const parsed = SLOT_SCHEMAS[b.component].safeParse(b.slots ?? {});
    if (!parsed.success) throw new Error(`Bad slots for ${b.component}: ${parsed.error.issues[0]?.message}`);
    const slots = parsed.data as Record<string, unknown>;
    const pinned = pinnedFor(b.component, sp, plan.buddyLines, slots);
    if (pinned === null) continue;
    if (b.component === "CompactForm") {
      // Required fields are pinned: the model may reorder, never drop them. Fields from the other line are removed.
      const order = slots.fieldOrder as FieldId[];
      const applicable = sp.screen === "report" ? sp.pins.applicableFields : CAR_FIELDS;
      const required = sp.screen === "report" ? sp.pins.requiredFields : REQUIRED_FIELDS;
      slots.fieldOrder = [...new Set([...order.filter((f) => applicable.includes(f)), ...required])];
    }
    blocks.push({ component: b.component, slots: { ...slots, ...pinned } });
  }
  // Code floor: when the situation has a priority action, it is always on the screen. The plan may place it;
  // if the plan left it out, it goes first.
  if (action && !blocks.some((x) => x.component === "PriorityAction")) {
    blocks.unshift({ component: "PriorityAction", slots: { size: needs.oneStep || needs.bigText ? "large" : "normal", action } });
  }
  return {
    textScale: needs.bigText ? "large" : plan.textScale,
    pace: needs.oneStep ? "one-step" : needs.hurry ? "compact" : plan.pace,
    blocks,
    buddyLines: plan.buddyLines,
    ...(dropped.length ? { dropped } : {}),
  };
}

// ---------------------------------------------------------------- resolve

export type PlanSource = "ai" | "replay" | "preset";

export interface ResolvedPlan {
  plan: RenderPlan;
  source: PlanSource;
  /** What the UI badge says. */
  badge: string;
  /** Numbers the guard blocked (for the red chip). */
  blocked: string[];
  fallbackReason: string | null;
}

/**
 * Validate a candidate plan (from the model or a replay fixture). On ANY failure fall back to the
 * persona preset and say why (D-06). The preset is trusted but still merged with pins.
 */
export function resolvePlan(candidate: unknown, candidateSource: PlanSource, preset: LayoutPlan, sp: ScreenPins, needs: Needs, situation?: Situation): ResolvedPlan {
  const presetResult = (reason: string | null, blocked: string[] = []): ResolvedPlan => ({
    plan: mergePins(preset, sp, needs, situation),
    source: "preset",
    badge: candidateSource === "preset" ? "Preset plan" : "Preset (AI unavailable)",
    blocked,
    fallbackReason: reason,
  });
  if (candidateSource === "preset" || candidate == null) return presetResult(candidate == null && candidateSource !== "preset" ? "no plan returned" : null);

  const parsed = LayoutPlan.safeParse(candidate);
  if (!parsed.success) return presetResult(`invalid plan: ${parsed.error.issues[0]?.path.join(".")} ${parsed.error.issues[0]?.message}`);

  const guard = numberGuard(parsed.data.buddyLines, sp.pins.numbers);
  if (!guard.ok) return presetResult(`number guard blocked: ${guard.extra.join(", ")}`, guard.extra);

  try {
    const plan = mergePins(parsed.data, sp, needs, situation);
    // A FreeCard the guard dropped is listed (red chip), but the rest of the plan is kept.
    const blocked = [...new Set((plan.dropped ?? []).flatMap((d) => d.blocked))];
    return { plan, source: candidateSource, badge: candidateSource === "ai" ? "AI plan" : "Replayed plan", blocked, fallbackReason: null };
  } catch (e) {
    return presetResult(`invalid slots: ${(e as Error).message}`);
  }
}

/** Persona comes from stated needs only (D-10). */
export type PersonaKey = "guided" | "hurry" | "standard";
export function personaKey(needs: Needs): PersonaKey {
  if (needs.oneStep) return "guided";
  if (needs.hurry) return "hurry";
  return "standard";
}
