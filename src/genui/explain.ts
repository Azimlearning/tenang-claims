/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { CATALOG_IDS, SLOT_SCHEMAS, numberGuard, personaKey, type CatalogId, type FieldId, type Mood, type PersonaKey, type RenderBlock, type RenderPlan, type ScreenPins } from "./plan";
import type { Needs } from "../core/types";

// "Why this layout?" in plain words, plus an audit of what a candidate plan TRIED to do.
// Pure and read-only: nothing here changes a plan or a pin. The audit only reports; resolvePlan() still decides.

export const NEED_WORDS: Record<keyof Needs, string> = {
  bigText: "big text",
  oneStep: "one step at a time",
  pictures: "pictures",
  hurry: "a quick version",
};

export const COMPONENT_INFO: Record<CatalogId, { label: string; purpose: string }> = {
  StepCard: { label: "One question at a time", purpose: "A big card that asks one thing, then the next." },
  CompactForm: { label: "Express form", purpose: "Every question on one short screen." },
  ClaimTracker: { label: "Claim tracker", purpose: "Where your claim is, like a parcel." },
  HolderBadge: { label: "Who has your claim", purpose: "Shows who must act next." },
  DeadlineClock: { label: "Deadline clock", purpose: "A rule and how long is left." },
  TowWarning: { label: "Tow truck warning", purpose: "A safety warning about unknown tow trucks." },
  BuddyTip: { label: "Nyu's tip", purpose: "A friendly line from Nyu the turtle." },
  PhotoChecklist: { label: "Photo checklist", purpose: "Which photos help your officer." },
  RouteExplainer: { label: "Claim route", purpose: "Which insurer your claim goes to." },
  CallMeCard: { label: "Call me card", purpose: "A phone number if you prefer to talk." },
};

export const PERSONA_INFO: Record<PersonaKey, { name: string; tagline: string }> = {
  guided: { name: "Guided", tagline: "One step at a time, with Nyu beside you" },
  hurry: { name: "Express", tagline: "Everything on one screen, about 2 minutes" },
  standard: { name: "Standard", tagline: "A clear, balanced layout" },
};

export function needsPhrase(needs: Needs): string {
  const on = (Object.keys(NEED_WORDS) as (keyof Needs)[]).filter((k) => needs[k]).map((k) => NEED_WORDS[k]);
  if (on.length === 0) return "";
  if (on.length === 1) return on[0];
  return `${on.slice(0, -1).join(", ")} and ${on[on.length - 1]}`;
}

/** Short summary of the layout choices in one block's slots (never its pinned values). */
export function describeSlots(block: RenderBlock): string {
  const s = block.slots;
  const bits: string[] = [];
  if (s.size === "large") bits.push("large");
  if (s.emphasis === "strong") bits.push("strong colour");
  if (s.tone === "urgent") bits.push("urgent tone");
  if (s.helperTone === "gentle") bits.push("gentle wording");
  if (s.picture === true || s.pictureHints === true) bits.push("pictures on");
  if (s.explainDepth === "detailed" || s.depth === "detailed") bits.push("more explanation");
  if (s.grouping === "two-column") bits.push("two columns");
  if (s.density === "dots") bits.push("dots only");
  if (s.density === "timeline") bits.push("full timeline");
  if (s.prominence === "banner") bits.push("banner");
  if (block.component === "DeadlineClock") bits.unshift(s.which === "reply" ? "reply to officer" : s.which === "kfk" ? "notice to insurer" : "police report");
  if (block.component === "BuddyTip" && typeof s.mood === "string") bits.push(`mood: ${s.mood}`);
  return bits.join(" · ");
}

/** The mood of the whole screen: the page override (from status, in code) wins, else Nyu's mood in the plan. */
export function screenMood(plan: RenderPlan, override?: Mood): Mood {
  if (override) return override;
  const tip = plan.blocks.find((b) => b.component === "BuddyTip");
  return (tip?.slots.mood as Mood | undefined) ?? "calm";
}

export function explainLayout(needs: Needs, plan: RenderPlan): { headline: string; reasons: string[] } {
  const persona = personaKey(needs);
  const asked = needsPhrase(needs);
  const names = plan.blocks.map((b) => COMPONENT_INFO[b.component].label.toLowerCase());
  const first = names[0] ?? "the form";
  const headline = asked
    ? `Because you asked for ${asked}, I chose the ${PERSONA_INFO[persona].name.toLowerCase()} layout and put ${first} first.`
    : `You have not asked for anything special, so I chose the standard layout and put ${first} first.`;
  const reasons: string[] = [];
  if (plan.textScale === "large") reasons.push("Text and buttons are larger on every card.");
  if (plan.pace === "one-step") reasons.push("Questions come one at a time, so there is never a long form.");
  else reasons.push("Everything sits on one screen, so you can fill it in fast.");
  if (needs.pictures) reasons.push("Choices have pictures next to them.");
  if (persona === "hurry") reasons.push("Nyu stays small in the corner and keeps tips short.");
  if (persona === "guided") reasons.push("Nyu is big and keeps you company on every step.");
  reasons.push(`${plan.blocks.length} cards are shown, in the order listed below.`);
  return { headline, reasons };
}

// ---------------------------------------------------------------- pinned facts (for the "locked" list)

export interface PinnedFact {
  label: string;
  value: string;
}

const FIELD_LABEL: Record<FieldId, string> = {
  what: "What happened", when: "When", where: "Where", plate: "Number plate", address: "Property address", injured: "Anyone hurt",
  drivable: "Can you drive it", police: "Police report", description: "Your description", estimate: "Repair estimate", photo: "Photos",
};

export function pinnedFactsFor(sp: ScreenPins): PinnedFact[] {
  if (sp.screen === "report") {
    const p = sp.pins;
    return [
      { label: "Required questions", value: p.requiredFields.map((f) => FIELD_LABEL[f]).join(", ") },
      ...p.rules.map((r) => ({ label: "Rule", value: r.text })),
      ...(p.towWarning ? [{ label: "Safety warning", value: p.towWarning.title }] : []),
      ...p.legal.map((l) => ({ label: "Legal text", value: l })),
    ];
  }
  const p = sp.pins;
  return [
    { label: "Status", value: p.statusLabel },
    { label: "Waiting on", value: p.holder.label },
    ...p.deadlines.map((d) => ({
      label: d.key === "police" ? "Police report deadline" : d.key === "kfk" ? "Notice to insurer" : "Reply deadline",
      value: d.done ? `${d.ruleText} (done)` : `${d.ruleText} ${d.countdown}`,
    })),
    { label: "Repair estimate", value: p.estimate },
    ...p.legal.map((l) => ({ label: "Legal text", value: l })),
  ];
}

// ---------------------------------------------------------------- audit of a candidate plan

export interface PlanAudit {
  /** Components the candidate asked for, in its order (may differ from what is shown after a fallback). */
  proposed: string[];
  /** Model lines the number guard read. */
  checkedLines: number;
  /** Numbers the guard blocked, with a little context, e.g. { token: "50,000", shown: "RM 50,000" }. */
  blocked: { token: string; shown: string }[];
  /** Slot keys the candidate tried to set that no component allows, e.g. DeadlineClock.ruleText. Dropped. */
  attempted: { component: string; key: string; value: string }[];
}

const clip = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Read-only audit. Runs numberGuard over the candidate's lines (the same check resolvePlan makes) and lists
 * slot keys outside each component's schema (zod strips them; pins would overwrite them anyway).
 */
export function auditCandidate(candidate: unknown, sp: ScreenPins): PlanAudit {
  const audit: PlanAudit = { proposed: [], checkedLines: 0, blocked: [], attempted: [] };
  if (!candidate || typeof candidate !== "object") return audit;
  const c = candidate as { blocks?: unknown; buddyLines?: unknown };
  const lines = Array.isArray(c.buddyLines) ? c.buddyLines.filter((l): l is string => typeof l === "string") : [];
  audit.checkedLines = lines.length;
  const guard = numberGuard(lines, sp.pins.numbers);
  audit.blocked = guard.extra.map((token) => {
    const m = lines.join(" ").match(new RegExp(`(?:RM\\s?)?${escapeRe(token)}`, "i"));
    return { token, shown: m ? m[0] : token };
  });
  if (Array.isArray(c.blocks)) {
    for (const b of c.blocks) {
      if (!b || typeof b !== "object") continue;
      const comp = (b as { component?: unknown }).component;
      if (typeof comp !== "string") continue;
      audit.proposed.push(comp);
      if (!(CATALOG_IDS as readonly string[]).includes(comp)) continue;
      const slots = (b as { slots?: unknown }).slots;
      if (!slots || typeof slots !== "object") continue;
      const allowed = Object.keys(SLOT_SCHEMAS[comp as CatalogId].shape);
      for (const [key, value] of Object.entries(slots)) {
        if (!allowed.includes(key)) audit.attempted.push({ component: comp, key, value: clip(typeof value === "string" ? value : JSON.stringify(value) ?? "") });
      }
    }
  }
  return audit;
}
