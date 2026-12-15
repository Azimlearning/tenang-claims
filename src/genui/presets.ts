/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-05, AI_JOURNAL.md#J-17
 * Human review: — — (pending: tone of Nyu's lines)
 */
import type { FreeCardSlots } from "./freecard";
import { personaKey, type LayoutPlan, type PersonaKey, type Screen } from "./plan";
import { NO_SITUATION, type Situation } from "./situation";
import type { Needs } from "../core/types";

// Hand-authored plans per persona (preset mode, the demo default — D-07).
// Nyu's lines carry tone only. They must not contain numbers unless the pins contain them.
// FreeCards here are HAND-WRITTEN from the same safe building blocks the AI may use (J-17), so the offline demo
// shows them too. They go through the same checks (numberGuard, fact words, pins) as a model-written card.

type Block = LayoutPlan["blocks"][number];
const free = (card: FreeCardSlots): Block => ({ component: "FreeCard", slots: card });
const titleOf = (b: Block) => String((b.slots as { title?: unknown }).title);

export const FREE_CARDS = {
  atScene: free({
    title: "If you are still at the scene",
    nodes: [
      { type: "steps", items: [
        "Move yourself and others away from traffic, if you can.",
        "Turn on your hazard lights.",
        "Take photos of both cars and the road before anything is moved.",
        "Swap names and phone contacts with the other driver.",
      ] },
      { type: "iconRow", icon: "camera", text: "Photos taken now save questions later." },
    ],
  }),
  plainSteps: free({
    title: "What happens next, in plain words",
    nodes: [
      { type: "pin", key: "statusLabel" },
      { type: "pin", key: "holder" },
      { type: "steps", items: [
        "A claims officer reads what you sent.",
        "If they need something, they ask you on this page.",
        "When they decide, you see it here first.",
      ] },
      { type: "callout", tone: "info", text: "You do not need to phone anyone to check. This page always shows the latest." },
    ],
  }),
  helper: free({
    title: "Helping someone with their claim?",
    nodes: [
      { type: "text", text: "Thank you for helping. You can fill this in together." },
      { type: "steps", items: [
        "Read each question out loud and answer it together.",
        "Use their car's details, not yours.",
        "Not sure? Pick the closest answer. The officer can ask later.",
      ] },
      { type: "pin", key: "phone" },
    ],
  }),
  injured: free({
    title: "If someone was hurt",
    nodes: [
      { type: "callout", tone: "warn", text: "Their health comes first. The claim can wait." },
      { type: "steps", items: [
        "Get medical help, even if the injury seems small.",
        "Keep any medical letters and receipts.",
        "Tell your officer someone was hurt, if they do not know yet.",
      ] },
    ],
  }),
  tow: free({
    title: "Waiting for a tow",
    nodes: [
      { type: "steps", items: [
        "Wait somewhere safe, away from moving traffic.",
        "Take photos of the car before it is moved.",
        "Take your valuables out of the car.",
      ] },
      { type: "callout", tone: "warn", children: [{ type: "pin", key: "towWarning" }] },
    ],
  }),
} satisfies Record<string, Block>;

export const PRESETS: Record<Screen, Record<PersonaKey, LayoutPlan>> = {
  report: {
    guided: {
      textScale: "large",
      pace: "one-step",
      blocks: [
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
        { component: "TowWarning", slots: { prominence: "banner" } },
        { component: "StepCard", slots: { helperTone: "gentle", picture: true, explainDepth: "detailed" } },
        { component: "DeadlineClock", slots: { which: "police", tone: "calm", size: "large" } },
        { component: "PhotoChecklist", slots: { pictureHints: true } },
        FREE_CARDS.atScene,
      ],
      buddyLines: [
        "Take a slow breath. We will go one small question at a time.",
        "You are doing well. Nothing here is a trick question.",
      ],
    },
    hurry: {
      textScale: "normal",
      pace: "compact",
      blocks: [
        { component: "CompactForm", slots: { grouping: "two-column" } },
        { component: "TowWarning", slots: { prominence: "card" } },
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
      ],
      buddyLines: ["Short version: fill this in, submit, track it here."],
    },
    standard: {
      textScale: "normal",
      pace: "compact",
      blocks: [
        { component: "TowWarning", slots: { prominence: "card" } },
        { component: "CompactForm", slots: { grouping: "single" } },
        { component: "DeadlineClock", slots: { which: "police", tone: "calm", size: "normal" } },
        FREE_CARDS.atScene,
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
      ],
      buddyLines: ["Tell us what happened. We will tell you who has your claim, always."],
    },
  },
  track: {
    guided: {
      textScale: "large",
      pace: "one-step",
      blocks: [
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
        { component: "HolderBadge", slots: { size: "large", emphasis: "strong" } },
        { component: "DeadlineClock", slots: { which: "reply", tone: "calm", size: "large" } },
        { component: "DeadlineClock", slots: { which: "police", tone: "calm", size: "large" } },
        { component: "ClaimTracker", slots: { density: "timeline" } },
        FREE_CARDS.plainSteps,
        { component: "RouteExplainer", slots: { depth: "detailed" } },
      ],
      buddyLines: ["Here is where your claim is. The big badge shows who is holding it right now."],
    },
    hurry: {
      textScale: "normal",
      pace: "compact",
      blocks: [
        { component: "HolderBadge", slots: { size: "normal", emphasis: "calm" } },
        { component: "ClaimTracker", slots: { density: "dots" } },
        { component: "DeadlineClock", slots: { which: "reply", tone: "urgent", size: "normal" } },
      ],
      buddyLines: ["Status at a glance."],
    },
    standard: {
      textScale: "normal",
      pace: "compact",
      blocks: [
        { component: "HolderBadge", slots: { size: "normal", emphasis: "calm" } },
        { component: "ClaimTracker", slots: { density: "timeline" } },
        { component: "DeadlineClock", slots: { which: "reply", tone: "calm", size: "normal" } },
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
      ],
      buddyLines: ["We will always show you who is holding your claim."],
    },
  },
};

// ---------------------------------------------------------------- needs modifiers + situation (J-17)

const NIGHT_LINE = "It is late, so I will keep this short and calm.";

/**
 * The preset for this person AND this moment: the persona preset, then the plain-words modifier, then the situation.
 * Situation facts come from code (situation.ts). What it does:
 *   injured      → call card and tow warning to the top, a gentle mood, an "if someone was hurt" card
 *   not drivable → tow warning first, a "waiting for a tow" card
 *   at roadside  → tow warning first, the "at the scene" card
 *   deadline     → the police deadline clock first, urgent and large (track)
 *   night        → calm mood, a short line, short explanations
 *   first claim  → the claim route explained in more detail
 *   helping      → a card that speaks to the helper
 * The priority action card itself is added by mergePins (code floor), so it is not placed here.
 */
export function presetFor(screen: Screen, needs: Needs, situation: Situation = NO_SITUATION): LayoutPlan {
  const base = PRESETS[screen][personaKey(needs)];
  let blocks: Block[] = base.blocks.map((b) => ({ component: b.component, slots: { ...(b.slots as Record<string, unknown>) } }));
  const lines = [...base.buddyLines];
  const find = (c: Block["component"], pred: (s: Record<string, unknown>) => boolean = () => true) =>
    blocks.find((b) => b.component === c && pred(b.slots as Record<string, unknown>));
  const set = (c: Block["component"], patch: Record<string, unknown>) => {
    for (const b of blocks) if (b.component === c) b.slots = { ...(b.slots as Record<string, unknown>), ...patch };
  };
  const front: Block[] = []; // highest priority first
  const cards: Block[] = []; // situation FreeCards, placed right after the front blocks
  const toFront = (c: Block["component"], slots: Record<string, unknown>, pred?: (s: Record<string, unknown>) => boolean) => {
    const existing = find(c, pred);
    blocks = blocks.filter((b) => b !== existing);
    front.push({ component: c, slots: { ...((existing?.slots as Record<string, unknown>) ?? {}), ...slots } });
  };
  const mood = (m: string) => set("BuddyTip", { mood: m });

  if (needs.plainWords) {
    set("StepCard", { explainDepth: "detailed" });
    set("RouteExplainer", { depth: "detailed" });
    if (screen === "track" && personaKey(needs) !== "hurry" && !blocks.some((b) => b.component === "FreeCard" && titleOf(b) === titleOf(FREE_CARDS.plainSteps))) {
      blocks.push(FREE_CARDS.plainSteps);
    }
  }
  if (situation.firstClaim && !situation.closed) {
    if (find("RouteExplainer")) set("RouteExplainer", { depth: "detailed" });
    else if (personaKey(needs) !== "hurry") blocks.push({ component: "RouteExplainer", slots: { depth: "detailed" } });
  }
  if (situation.night) {
    mood("calm");
    if (!situation.firstClaim) set("RouteExplainer", { depth: "short" });
    if (lines.length < 4 && find("BuddyTip")) {
      lines.push(NIGHT_LINE);
      set("BuddyTip", { line: lines.length - 1 });
    }
  }
  if (screen === "track" && situation.deadlineSoon) {
    toFront("DeadlineClock", { which: "police", tone: "urgent", size: "large" }, (s) => s.which === "police");
  }
  if (situation.injured) {
    toFront("CallMeCard", { show: true });
    toFront("TowWarning", { prominence: "banner" });
    mood("sorry"); // shown as "Gentle"
    cards.push(FREE_CARDS.injured);
  }
  if (situation.notDrivable || situation.atRoadside) {
    if (!front.some((b) => b.component === "TowWarning")) toFront("TowWarning", { prominence: "banner" });
    if (situation.notDrivable) cards.push(FREE_CARDS.tow);
  }
  if (situation.atRoadside) cards.push(FREE_CARDS.atScene);
  if (situation.helping) cards.unshift(FREE_CARDS.helper);

  // At most 2 FreeCards: the situation's own cards win over the persona's.
  const situationTitles = new Set(cards.map(titleOf));
  blocks = blocks.filter((b) => b.component !== "FreeCard" || !situationTitles.has(titleOf(b)));
  let room = Math.max(0, 2 - cards.length);
  blocks = blocks.filter((b) => b.component !== "FreeCard" || room-- > 0);
  const all = [...front, ...cards.slice(0, 2), ...blocks];
  // Keep within the plan limit by dropping the least important extras, never the form or the claim facts.
  const optional: Block["component"][] = ["PhotoChecklist", "RouteExplainer", "BuddyTip", "FreeCard", "DeadlineClock"];
  for (const c of optional) {
    while (all.length > 7 && all.some((b) => b.component === c)) all.splice(all.map((b) => b.component).lastIndexOf(c), 1);
  }
  return { ...base, blocks: all, buddyLines: lines };
}
