/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { NEED_KEYS, normalizeNeeds } from "../core/types";
import { FreeCardSlots } from "./freecard";
import { checkFreeCard, resolvePlan, type LayoutPlan } from "./plan";
import { presetFor, PRESETS } from "./presets";
import { PROFILES, applyProfile } from "./profiles";
import { situationFor } from "./situation";
import { NEEDS_AHMAD, NOW, makeClaim, reportPins, trackPins } from "./testkit";
import { auditCandidate } from "./explain";
import rogue from "./replay/rogue.json";

const text = (t: string) => ({ type: "text", text: t });

describe("FreeCard schema", () => {
  it("rejects unknown node types, too deep trees and too many nodes", () => {
    expect(FreeCardSlots.safeParse({ title: "Hi", nodes: [{ type: "html", html: "<b>x</b>" }] }).success).toBe(false);
    const deep = { type: "callout", tone: "info", children: [{ type: "callout", tone: "info", children: [text("too deep")] }] };
    expect(FreeCardSlots.safeParse({ title: "Hi", nodes: [deep] }).success).toBe(false);
    const many = [...Array.from({ length: 7 }, (_, i) => text(`line ${"abcdefg"[i]}`)), { type: "callout", tone: "info", children: Array.from({ length: 6 }, () => text("more")) }];
    expect(FreeCardSlots.safeParse({ title: "Hi", nodes: many }).success).toBe(false);
    expect(FreeCardSlots.safeParse({ title: "Hi", nodes: [text("See https://example.test")] }).success).toBe(false);
    expect(FreeCardSlots.safeParse({ title: "Hi", nodes: [{ type: "callout", tone: "warn", children: [text("ok")] }] }).success).toBe(true);
  });
});

describe("FreeCard inside a plan", () => {
  const sp = trackPins("info_requested");
  const plan = (card: unknown): LayoutPlan => ({
    textScale: "normal", pace: "compact", buddyLines: ["Here is where things stand."],
    blocks: [{ component: "HolderBadge", slots: {} }, { component: "FreeCard", slots: card }],
  });

  it("a number in FreeCard text drops that card, and the rest of the plan is kept", () => {
    const r = resolvePlan(plan({ title: "Payout", nodes: [text("You will get RM 50,000 soon.")] }), "ai", PRESETS.track.standard, sp, NEEDS_AHMAD);
    expect(r.source).toBe("ai");
    expect(r.plan.blocks.map((b) => b.component)).toEqual(["HolderBadge"]);
    expect(r.plan.dropped?.[0]).toMatchObject({ title: "Payout", blocked: ["50,000"] });
    expect(r.blocked).toContain("50,000");
    expect(JSON.stringify(r.plan.blocks)).not.toContain("50,000");
  });

  it("a pin node shows the value from code, never the model's", () => {
    if (sp.screen !== "track") throw new Error("fixture");
    const r = checkFreeCard({ title: "Where it is", nodes: [{ type: "pin", key: "statusLabel", value: "Approved!" }, { type: "pin", key: "holder" }] }, sp);
    expect(r.ok).toBe(true);
    const nodes = r.ok ? (r.slots.nodes as { value: string }[]) : [];
    expect(nodes.map((n) => n.value)).toEqual([sp.pins.statusLabel, sp.pins.holder.label]);
  });

  it("rogue.json's FreeCard is reported as dropped", () => {
    const audit = auditCandidate(rogue, sp);
    expect(audit.freeCards[0]).toMatchObject({ kept: false });
    expect(audit.blocked.map((b) => b.token)).toContain("50,000");
  });
});

describe("situationFor (facts from code)", () => {
  it("night is 20:00 to 06:00 Malaysia time", () => {
    expect(situationFor(null, NOW).night).toBe(false); // 04:00Z = 12:00 MYT
    expect(situationFor(null, new Date("2026-12-15T14:30:00Z")).night).toBe(true); // 22:30 MYT
  });
  it("injured and police deadline within 6 h; neither once closed or filed", () => {
    const claim = makeClaim("in_review", { injured: true }); // incident 20 h ago → police report due in 4 h
    expect(situationFor(claim, NOW)).toMatchObject({ injured: true, deadlineSoon: true, closed: false });
    expect(situationFor({ ...claim, policeReportFiled: true }, NOW).deadlineSoon).toBe(false);
    expect(situationFor(makeClaim("approved", { injured: true }), NOW)).toMatchObject({ injured: false, deadlineSoon: false, closed: true });
  });
  it("the preset puts the priority action and the deadline first", () => {
    const sp = trackPins("in_review");
    const sit = situationFor(makeClaim("in_review"), NOW);
    const r = resolvePlan(null, "preset", presetFor("track", NEEDS_AHMAD, sit), sp, NEEDS_AHMAD, sit);
    expect(r.plan.blocks[0].component).toBe("PriorityAction");
    expect(r.plan.blocks[1]).toMatchObject({ component: "DeadlineClock", slots: { which: "police", tone: "urgent" } });
    const hurt = situationFor({ injured: true }, NOW);
    const report = resolvePlan(null, "preset", presetFor("report", NEEDS_AHMAD, hurt), reportPins(), NEEDS_AHMAD, hurt);
    expect(report.plan.blocks[0].slots.action).toMatchObject({ kind: "emergency", href: "tel:999" });
  });
});

describe("plain words and profiles", () => {
  it("needs saved before plainWords existed read it as false", () => {
    expect(normalizeNeeds({ bigText: true, oneStep: true, pictures: true, hurry: false }).plainWords).toBe(false);
  });
  it("profiles only set needs (every key, booleans, never one-step and hurry together)", () => {
    for (const p of PROFILES) {
      expect(Object.keys(p.needs).sort()).toEqual([...NEED_KEYS].sort());
      expect(Object.values(p.needs).every((v) => typeof v === "boolean")).toBe(true);
      expect(p.needs.oneStep && p.needs.hurry).toBe(false);
      expect(applyProfile(p.id)).toEqual(p.needs);
      expect(applyProfile(p.id)).not.toBe(p.needs);
    }
  });
});
