/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { compareFact, pinnedFacts } from "./compare";
import type { RenderPlan } from "../../genui/plan";

const plan = (blocks: RenderPlan["blocks"]): RenderPlan => ({ textScale: "normal", pace: "compact", blocks, buddyLines: [] });

describe("pinnedFacts / compareFact", () => {
  const holder = { holder: { kind: "officer", label: "Waiting on: Officer Mei Ling" }, dueAt: null };
  it("matches the same pinned slots even when layout slots differ", () => {
    const a = pinnedFacts(plan([{ component: "HolderBadge", slots: { size: "large", emphasis: "strong", ...holder } }]));
    const b = pinnedFacts(plan([{ component: "HolderBadge", slots: { size: "normal", emphasis: "calm", ...holder } }]));
    expect(compareFact(a, b, "holder")).toBe("same");
  });
  it("flags a different pinned value", () => {
    const a = pinnedFacts(plan([{ component: "HolderBadge", slots: holder }]));
    const b = pinnedFacts(plan([{ component: "HolderBadge", slots: { ...holder, dueAt: "2026-01-01T00:00:00Z" } }]));
    expect(compareFact(a, b, "holder")).toBe("different");
  });
  it("reports facts that only one persona shows, and facts neither shows", () => {
    const a = pinnedFacts(plan([{ component: "HolderBadge", slots: holder }]));
    const b = pinnedFacts(plan([]));
    expect(compareFact(a, b, "holder")).toBe("same-left-only");
    expect(compareFact(b, a, "holder")).toBe("same-right-only");
    expect(compareFact(a, b, "tow")).toBe("neither");
  });
  it("keys deadline clocks by which deadline they show", () => {
    const f = pinnedFacts(plan([{ component: "DeadlineClock", slots: { which: "police", ruleText: "r", dueAt: "d", countdown: "c", overdue: false, done: false, footnote: "f" } }]));
    expect([...f.keys()]).toEqual(["deadline.police"]);
  });
});
