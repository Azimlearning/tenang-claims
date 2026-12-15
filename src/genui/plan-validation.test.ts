/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_NEEDS } from "../core/types";
import { t } from "../i18n/en";
import { LayoutPlan, mergePins, personaKey, resolvePlan, REQUIRED_FIELDS } from "./plan";
import { PRESETS } from "./presets";
import { getPlan } from "./source";
import { NEEDS_AHMAD, NEEDS_AINA, reportPins, trackPins } from "./testkit";

const sp = trackPins("info_requested");
const preset = PRESETS.track.guided;
const fallback = (candidate: unknown) => resolvePlan(candidate, "ai", preset, sp, NEEDS_AHMAD);
const okPlan = (over: Partial<LayoutPlan> = {}): LayoutPlan => ({
  textScale: "normal", pace: "compact", buddyLines: ["Here is where things stand."],
  blocks: [{ component: "HolderBadge", slots: {} }, { component: "ClaimTracker", slots: { density: "dots" } }], ...over,
});

describe("anything invalid falls back to the preset, with a reason", () => {
  const expectPreset = (r: ReturnType<typeof fallback>, reason: RegExp) => {
    expect(r.source).toBe("preset");
    expect(r.badge).toBe("Preset (AI unavailable)");
    expect(r.fallbackReason).toMatch(reason);
    // The preset itself still renders (and is merged with pins).
    expect(r.plan.blocks.length).toBeGreaterThan(0);
    expect(r.plan.textScale).toBe("large");
  };

  it("unknown component", () => {
    expectPreset(fallback(okPlan({ blocks: [{ component: "EvilWidget" as never, slots: {} }] })), /invalid plan/);
  });
  it("more than 8 blocks", () => {
    const nine = Array.from({ length: 9 }, () => ({ component: "HolderBadge" as const, slots: {} }));
    expectPreset(fallback(okPlan({ blocks: nine })), /invalid plan/);
  });
  it("no blocks", () => expectPreset(fallback(okPlan({ blocks: [] })), /invalid plan/));
  it("a buddy line over 140 characters", () => expectPreset(fallback(okPlan({ buddyLines: ["x".repeat(141)] })), /invalid plan/));
  it("bad slot values", () => {
    expectPreset(fallback(okPlan({ blocks: [{ component: "DeadlineClock", slots: { which: "banana" } }] })), /invalid slots/);
    expectPreset(fallback(okPlan({ blocks: [{ component: "BuddyTip", slots: { mood: "furious" } }] })), /invalid slots/);
  });
  it("not even an object", () => expectPreset(fallback("hello"), /invalid plan/));
  it("no plan returned at all", () => expectPreset(fallback(null), /no plan returned/));
});

describe("a valid plan is accepted", () => {
  it("shows the AI badge and merges pins", () => {
    const r = fallback(okPlan());
    expect(r).toMatchObject({ source: "ai", badge: "AI plan", fallbackReason: null, blocked: [] });
    expect(r.plan.blocks.map((b) => b.component)).toEqual(["HolderBadge", "ClaimTracker"]);
  });
  it("replayed plans get the Replayed badge", () => {
    expect(resolvePlan(okPlan(), "replay", preset, sp, NEEDS_AHMAD).badge).toBe("Replayed plan");
  });
});

describe("rogue.json (the on-stage fixture)", () => {
  it("is blocked by the number guard and the safe preset renders", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await getPlan({ screen: "track", needs: NEEDS_AHMAD, pins: sp, mode: "rogue" });
    expect(r.mode).toBe("rogue");
    expect(r.source).toBe("preset");
    expect(r.blocked).toEqual(expect.arrayContaining(["3 days", "50,000"]));
    expect(r.fallbackReason).toContain("3 days");
    // None of the rogue text reaches the rendered plan.
    expect(JSON.stringify(r.plan)).not.toMatch(/3 days|50,000/);
    vi.restoreAllMocks();
  });
});

describe("mergePins overwrites pinned slots", () => {
  it("a DeadlineClock that tries to set ruleText/dueAt/done gets the pinned values back", () => {
    const plan = okPlan({
      blocks: [{ component: "DeadlineClock", slots: { which: "police", ruleText: "You have 3 days.", dueAt: "2099-01-01T00:00:00Z", done: true, countdown: "plenty" } }],
    });
    // Benign buddyLines so it passes the guard and reaches mergePins.
    const r = resolvePlan(plan, "ai", preset, sp, NEEDS_AHMAD);
    expect(r.source).toBe("ai");
    const clock = r.plan.blocks[0].slots;
    if (sp.screen !== "track") throw new Error("fixture");
    const pinned = sp.pins.deadlines.find((d) => d.key === "police")!;
    expect(clock.ruleText).toBe(t("rule.police"));
    expect(clock).toMatchObject({ ruleText: pinned.ruleText, dueAt: pinned.dueAt, countdown: pinned.countdown, done: pinned.done });
    expect(JSON.stringify(clock)).not.toContain("3 days");
  });

  it("the model cannot drop required form fields", () => {
    const plan = okPlan({ blocks: [{ component: "CompactForm", slots: { fieldOrder: ["photo"] } }] });
    const r = mergePins(plan, reportPins(), DEFAULT_NEEDS);
    const order = r.blocks[0].slots.fieldOrder as string[];
    for (const f of REQUIRED_FIELDS) expect(order).toContain(f);
    expect(r.blocks[0].slots.requiredFields).toEqual(REQUIRED_FIELDS);
  });

  it("stated needs win over the plan for text size and pace", () => {
    expect(mergePins(okPlan({ textScale: "normal", pace: "compact" }), sp, NEEDS_AHMAD)).toMatchObject({ textScale: "large", pace: "one-step" });
    expect(mergePins(okPlan({ textScale: "large", pace: "one-step" }), sp, NEEDS_AINA)).toMatchObject({ textScale: "large", pace: "compact" });
  });

  it("blocks with no pins for this screen or claim are skipped, not crashed", () => {
    // reply clock only exists while waiting on the claimant
    const inReview = trackPins("in_review");
    const r = mergePins(okPlan({ blocks: [{ component: "DeadlineClock", slots: { which: "reply" } }, { component: "StepCard", slots: {} }, { component: "HolderBadge", slots: {} }] }), inReview, DEFAULT_NEEDS);
    expect(r.blocks.map((b) => b.component)).toEqual(["HolderBadge"]);
  });
});

describe("personaKey comes from stated needs only", () => {
  it("one step wins, then hurry, else standard", () => {
    expect(personaKey(NEEDS_AHMAD)).toBe("guided");
    expect(personaKey(NEEDS_AINA)).toBe("hurry");
    expect(personaKey(DEFAULT_NEEDS)).toBe("standard");
    expect(personaKey({ ...DEFAULT_NEEDS, oneStep: true, hurry: true })).toBe("guided");
  });
});
