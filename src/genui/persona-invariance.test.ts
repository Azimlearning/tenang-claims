/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { buildPins } from "../core/pins";
import { DEFAULT_NEEDS } from "../core/types";
import type { Status } from "../core/status";
import { PRESETS } from "./presets";
import { personaKey, resolvePlan, type RenderBlock, type RenderPlan, type ScreenPins } from "./plan";
import { NEEDS_AHMAD, NEEDS_AINA, NOW, makeClaim, makeHistory, reportPins, trackPins } from "./testkit";

// The wow moment (brief §2): same accident, two personas, completely different screens, identical pinned facts.

/** The slot keys that code pins per component (see pinnedFor in plan.ts). Everything else is presentation. */
const PINNED_KEYS: Record<string, string[]> = {
  ClaimTracker: ["steps", "history", "statusLabel"],
  HolderBadge: ["holder", "dueAt"],
  DeadlineClock: ["ruleText", "dueAt", "countdown", "overdue", "done", "footnote"],
  TowWarning: ["title", "body"],
  PhotoChecklist: ["angles"],
  RouteExplainer: ["rules", "legal"],
  StepCard: ["requiredFields", "legal"],
  CompactForm: ["requiredFields", "legal"],
  CallMeCard: ["phone"],
};

/** component (+ which clock) → its pinned values */
function pinnedByBlock(plan: RenderPlan): Map<string, unknown> {
  const out = new Map<string, unknown>();
  for (const b of plan.blocks as RenderBlock[]) {
    if (!PINNED_KEYS[b.component]) continue; // BuddyTip is tone only (guarded by numberGuard), not a pin
    const key = b.component === "DeadlineClock" ? `DeadlineClock:${String(b.slots.which)}` : b.component;
    if (!out.has(key)) out.set(key, Object.fromEntries(PINNED_KEYS[b.component].map((k) => [k, b.slots[k]])));
  }
  return out;
}

const render = (sp: ScreenPins, needs: typeof NEEDS_AHMAD) =>
  resolvePlan(null, "preset", PRESETS[sp.screen][personaKey(needs)], sp, needs);

describe("buildPins does not depend on who is looking", () => {
  it("is identical on every call for the same claim", () => {
    const claim = makeClaim("info_requested");
    const h = makeHistory("info_requested");
    expect(buildPins(claim, h, NOW)).toEqual(buildPins(claim, h, NOW));
  });
});

describe.each(["submitted", "in_review", "info_requested", "approved", "rejected"] as Status[])("track screen, claim is %s", (status) => {
  const sp = trackPins(status);
  const ahmad = render(sp, NEEDS_AHMAD);
  const aina = render(sp, NEEDS_AINA);

  it("the two personas get different layouts", () => {
    expect(ahmad.plan.textScale).toBe("large");
    expect(aina.plan.textScale).toBe("normal");
    expect(ahmad.plan.pace).toBe("one-step");
    expect(aina.plan.pace).toBe("compact");
    expect(ahmad.plan.blocks.map((b) => b.component)).not.toEqual(aina.plan.blocks.map((b) => b.component));
  });

  it("every pinned value is identical wherever the component appears in both", () => {
    const a = pinnedByBlock(ahmad.plan);
    const b = pinnedByBlock(aina.plan);
    const shared = [...a.keys()].filter((k) => b.has(k));
    expect(shared).toContain("HolderBadge");
    expect(shared).toContain("ClaimTracker");
    for (const k of shared) expect(a.get(k), k).toEqual(b.get(k));
  });

  it("and equal to the pins themselves, not just to each other", () => {
    if (sp.screen !== "track") throw new Error("fixture");
    for (const r of [ahmad, aina]) {
      const m = pinnedByBlock(r.plan);
      expect(m.get("HolderBadge")).toEqual({ holder: sp.pins.holder, dueAt: sp.pins.holderDueAt });
      expect(m.get("ClaimTracker")).toMatchObject({ steps: sp.pins.steps, history: sp.pins.history, statusLabel: sp.pins.statusLabel });
    }
  });
});

describe("info requested: the reply deadline is the same for both", () => {
  it("DeadlineClock:reply matches", () => {
    const sp = trackPins("info_requested");
    const a = pinnedByBlock(render(sp, NEEDS_AHMAD).plan).get("DeadlineClock:reply");
    const b = pinnedByBlock(render(sp, NEEDS_AINA).plan).get("DeadlineClock:reply");
    expect(a).toBeDefined();
    expect(a).toEqual(b);
  });
});

describe("report screen", () => {
  const sp = reportPins();
  const ahmad = render(sp, NEEDS_AHMAD);
  const aina = render(sp, NEEDS_AINA);

  it("different forms: one step at a time vs one compact form", () => {
    expect(ahmad.plan.blocks.map((b) => b.component)).toContain("StepCard");
    expect(aina.plan.blocks.map((b) => b.component)).toContain("CompactForm");
  });
  it("tow warning, police rule and required fields are identical", () => {
    const a = pinnedByBlock(ahmad.plan);
    const b = pinnedByBlock(aina.plan);
    expect(a.get("TowWarning")).toEqual(b.get("TowWarning"));
    for (const k of [...a.keys()].filter((k) => b.has(k))) expect(a.get(k), k).toEqual(b.get(k));
    expect(a.get("TowWarning")).toBeDefined();
    expect((a.get("StepCard") as { requiredFields: string[] }).requiredFields).toEqual((b.get("CompactForm") as { requiredFields: string[] }).requiredFields);
  });

  it("the police rule clock is identical for Ahmad and a persona with no stated needs", () => {
    const standard = pinnedByBlock(render(sp, DEFAULT_NEEDS).plan);
    expect(standard.get("DeadlineClock:police")).toBeDefined();
    expect(standard.get("DeadlineClock:police")).toEqual(pinnedByBlock(ahmad.plan).get("DeadlineClock:police"));
  });
});
