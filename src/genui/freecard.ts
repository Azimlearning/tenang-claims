/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { z } from "zod";
import { EMERGENCY_NUMBER } from "../i18n/en";

// FREE GENERATION, SAFELY (J-17). A FreeCard is a small card the model composes itself, but only from a fixed set of
// SAFE PRIMITIVES as a JSON tree: no HTML, no markdown, no links, no images, no handlers. React renders each node as a
// plain element, so model text is always text. Facts (money, dates, statuses, deadlines, phone numbers) can only appear
// through a `pin` node, whose value CODE fills from the pins. All model text still goes through numberGuard
// (plan.ts); a card that fails is dropped on its own and the rest of the plan survives.

export const FREE_NODE_TYPES = ["heading", "text", "bulletList", "steps", "callout", "chips", "iconRow", "divider", "pin"] as const;
export const CALLOUT_TONES = ["info", "warn", "success"] as const;
/** Icon names the model may use. The renderer maps each one to a lucide icon; anything else is rejected. */
export const FREE_ICONS = ["phone", "camera", "car", "alert", "shield", "clock", "map-pin", "file", "heart", "users", "check", "info", "moon", "truck", "hand"] as const;
/** Facts a pin node may ask for. Values come from code (pinValue), never from the model. */
export const FREE_PIN_KEYS = [
  "statusLabel", "holder", "deadline:police", "deadline:kfk", "deadline:reply", "estimate", "openQuestion", "towWarning", "phone", "emergency",
] as const;
export type FreePinKey = (typeof FREE_PIN_KEYS)[number];

export const FREE_LIMITS = { depth: 3, nodes: 12, perPlan: 2 } as const;

export type FreeNode =
  | { type: "heading"; text: string }
  | { type: "text"; text: string }
  | { type: "bulletList"; items: string[] }
  | { type: "steps"; items: string[] }
  | { type: "callout"; tone: (typeof CALLOUT_TONES)[number]; text?: string; children?: FreeNode[] }
  | { type: "chips"; items: string[] }
  | { type: "iconRow"; icon: (typeof FREE_ICONS)[number]; text: string }
  | { type: "divider" }
  | { type: "pin"; key: FreePinKey };

/** A pin node after code filled it in. */
export interface ResolvedPinNode {
  type: "pin";
  key: FreePinKey;
  label: string;
  value: string;
}
export type RenderFreeNode = Exclude<FreeNode, { type: "pin" } | { type: "callout" }> | ResolvedPinNode | { type: "callout"; tone: (typeof CALLOUT_TONES)[number]; text?: string; children?: RenderFreeNode[] };

// Text is plain words only: anything that looks like markup, a link or an email is rejected outright.
const UNSAFE_TEXT = /<\s*\/?\s*[a-z!]|https?:|www\.|\]\(|javascript:|@[a-z0-9-]+\./i;
const txt = (max: number) => z.string().trim().min(1).max(max).refine((s) => !UNSAFE_TEXT.test(s), "no markup or links");
const list = (max: number) => z.array(txt(max)).min(1).max(6);

export const FreeNodeSchema: z.ZodType<FreeNode> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("heading"), text: txt(80) }),
    z.object({ type: z.literal("text"), text: txt(240) }),
    z.object({ type: z.literal("bulletList"), items: list(120) }),
    z.object({ type: z.literal("steps"), items: list(120) }),
    z
      .object({ type: z.literal("callout"), tone: z.enum(CALLOUT_TONES).default("info"), text: txt(200).optional(), children: z.array(FreeNodeSchema).max(6).optional() })
      .refine((c) => c.text || c.children?.length, "a callout needs text or children"),
    z.object({ type: z.literal("chips"), items: z.array(txt(32)).min(1).max(6) }),
    z.object({ type: z.literal("iconRow"), icon: z.enum(FREE_ICONS), text: txt(80) }),
    z.object({ type: z.literal("divider") }),
    z.object({ type: z.literal("pin"), key: z.enum(FREE_PIN_KEYS) }),
  ]),
) as z.ZodType<FreeNode>;

function walk(nodes: FreeNode[], depth: number, visit: (n: FreeNode, depth: number) => void) {
  for (const n of nodes) {
    visit(n, depth);
    if (n.type === "callout" && n.children) walk(n.children, depth + 1, visit);
  }
}

/** Node count and the deepest level (top-level nodes are level 2: the card itself is level 1). */
export function treeStats(nodes: FreeNode[]): { count: number; depth: number } {
  let count = 0;
  let depth = 1;
  walk(nodes, 2, (_, d) => {
    count++;
    depth = Math.max(depth, d);
  });
  return { count, depth };
}

export const FreeCardSlots = z
  .object({ title: txt(60), nodes: z.array(FreeNodeSchema).min(1).max(FREE_LIMITS.nodes) })
  .superRefine((card, ctx) => {
    const { count, depth } = treeStats(card.nodes);
    if (depth > FREE_LIMITS.depth) ctx.addIssue({ code: "custom", message: `too deep (${depth} levels, max ${FREE_LIMITS.depth})` });
    if (count > FREE_LIMITS.nodes) ctx.addIssue({ code: "custom", message: `too many nodes (${count}, max ${FREE_LIMITS.nodes})` });
  });
export type FreeCardSlots = z.infer<typeof FreeCardSlots>;

/**
 * What the MODEL sees: one flat node shape with optional fields (far smaller as JSON Schema than a recursive union,
 * which keeps the live prompt fast). The server still validates against the strict FreeCardSlots above.
 */
const flatNode = {
  type: z.enum(FREE_NODE_TYPES),
  text: z.string().max(240).optional(),
  items: z.array(z.string().max(120)).max(6).optional(),
  tone: z.enum(CALLOUT_TONES).optional(),
  icon: z.enum(FREE_ICONS).optional(),
  key: z.enum(FREE_PIN_KEYS).optional(),
};
export const FreeCardForModel = z.object({
  title: z.string().max(60),
  nodes: z.array(z.object({ ...flatNode, children: z.array(z.object(flatNode)).max(6).optional() })).max(10),
});

/** Every piece of model-written text in a card, for numberGuard. */
export function freeCardTexts(card: FreeCardSlots): string[] {
  const out = [card.title];
  walk(card.nodes, 1, (n) => {
    if ("text" in n && typeof n.text === "string") out.push(n.text);
    if ("items" in n) out.push(...n.items);
  });
  return out;
}

// Status words and promises are facts too: in free text they would be the model deciding. Only a pin may say them.
const FACT_WORDS = /\b(approved|rejected|denied|guaranteed?|payouts?|compensation|you will be paid|we will pay|fully covered)\b/i;
export function factWords(texts: string[]): string[] {
  return [...new Set(texts.flatMap((s) => s.match(new RegExp(FACT_WORDS, "gi")) ?? []).map((w) => w.toLowerCase()))];
}

// ---------------------------------------------------------------- pin values (code only)

/** The facts a pin node may show, built by code from the screen's pins. Missing = the node is left out. */
export type PinSource =
  | { screen: "report"; rules: { key: string; text: string }[]; towWarning: { title: string; body: string } | null }
  | {
      screen: "track";
      statusLabel: string;
      holder: { label: string };
      deadlines: { key: string; ruleText: string; countdown: string; done: boolean }[];
      estimate: string;
      openQuestion: string | null;
      towWarning: { title: string; body: string } | null;
    };

export const DEMO_PHONE = "03-0000 0000"; // synthetic number (brief §6)

export function pinValue(key: FreePinKey, src: PinSource): { label: string; value: string } | null {
  if (key === "phone") return { label: "Prefer a call?", value: `${DEMO_PHONE} (demo number)` };
  if (key === "emergency") return { label: "Emergency", value: EMERGENCY_NUMBER };
  if (key === "towWarning") return src.towWarning ? { label: src.towWarning.title, value: src.towWarning.body } : null;
  if (src.screen === "report") {
    if (key === "deadline:police" || key === "deadline:kfk") {
      const rule = src.rules.find((r) => r.key === (key === "deadline:kfk" ? "rule.kfk" : "rule.police"));
      return rule ? { label: "Rule", value: rule.text } : null;
    }
    return null; // no claim yet: no status, holder, estimate or question
  }
  switch (key) {
    case "statusLabel":
      return { label: "Status", value: src.statusLabel };
    case "holder":
      return { label: "Who has your claim", value: src.holder.label };
    case "estimate":
      return { label: "Repair estimate", value: src.estimate };
    case "openQuestion":
      return src.openQuestion ? { label: "Your officer asked", value: src.openQuestion } : null;
    default: {
      const which = key.slice("deadline:".length);
      const d = src.deadlines.find((x) => x.key === which);
      return d ? { label: d.ruleText, value: d.done ? "Done" : d.countdown } : null;
    }
  }
}

/** Fill every pin node from code; drop pins with no value on this screen. */
export function resolveFreeNodes(nodes: FreeNode[], src: PinSource): RenderFreeNode[] {
  const out: RenderFreeNode[] = [];
  for (const n of nodes) {
    if (n.type === "pin") {
      const v = pinValue(n.key, src);
      if (v) out.push({ type: "pin", key: n.key, ...v });
    } else if (n.type === "callout") {
      out.push({ ...n, children: n.children ? resolveFreeNodes(n.children, src) : undefined });
    } else out.push(n);
  }
  return out;
}
