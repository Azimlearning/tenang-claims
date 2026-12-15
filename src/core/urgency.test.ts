/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { HOUR_MS } from "./clock";
import { WEIGHTS, urgencyScore, type UrgencyInput } from "./urgency";

const NOW = new Date("2026-12-15T04:00:00Z");
const ago = (h: number) => new Date(NOW.getTime() - h * HOUR_MS);

// A calm baseline: nothing flagged, police report filed, nothing waiting.
const base: UrgencyInput = { status: "submitted", injured: false, drivable: true, policeReportFiled: true, incidentAt: ago(100), lastChangeAt: NOW };
const score = (o: Partial<UrgencyInput>) => urgencyScore({ ...base, ...o }, NOW);

describe("urgency weights (brief §5)", () => {
  it("baseline scores 0 with no reasons", () => {
    expect(score({})).toEqual({ score: 0, reasons: [] });
  });
  it("injured is +50", () => expect(score({ injured: true }).score).toBe(50));
  it("car not drivable is +20", () => expect(score({ drivable: false }).score).toBe(20));
  it("waiting is +2 per full hour", () => {
    expect(score({ lastChangeAt: ago(5) }).score).toBe(10);
    expect(score({ lastChangeAt: new Date(NOW.getTime() - 59 * 60_000) }).score).toBe(0); // 59 min = 0 full hours
  });
  it("waiting is capped at 30", () => {
    expect(score({ lastChangeAt: ago(15) }).score).toBe(30);
    expect(score({ lastChangeAt: ago(500) }).score).toBe(WEIGHTS.waitingCap);
  });
});

describe("waiting counts only while the ball is with the officer", () => {
  it.each(["submitted", "in_review"] as const)("%s earns waiting points", (status) => {
    expect(score({ status, lastChangeAt: ago(10) }).score).toBe(20);
  });
  it.each(["info_requested", "approved", "rejected"] as const)("%s earns none", (status) => {
    expect(score({ status, lastChangeAt: ago(10) }).score).toBe(0);
  });
});

describe("police report within 6 hours", () => {
  it("adds +15 when due in 4 h and not filed", () => {
    const r = score({ policeReportFiled: false, incidentAt: ago(20) });
    expect(r.score).toBe(15);
    expect(r.reasons.map((x) => x.code)).toEqual(["police_deadline"]);
  });
  it("includes the 6 h boundary", () => expect(score({ policeReportFiled: false, incidentAt: ago(18) }).score).toBe(15));
  it("does not apply when due in 7 h", () => expect(score({ policeReportFiled: false, incidentAt: ago(17) }).score).toBe(0));
  it("does not apply once overdue", () => expect(score({ policeReportFiled: false, incidentAt: ago(30) }).score).toBe(0));
  it("does not apply when the report is filed", () => expect(score({ policeReportFiled: true, incidentAt: ago(20) }).score).toBe(0));
  it("does not apply to closed claims", () => {
    expect(score({ status: "approved", policeReportFiled: false, incidentAt: ago(20) }).score).toBe(0);
  });
});

describe("combined", () => {
  it("adds every weight: 50 + 20 + 30 + 15", () => {
    const r = score({ injured: true, drivable: false, lastChangeAt: ago(40), policeReportFiled: false, incidentAt: ago(20) });
    expect(r.score).toBe(115);
    expect(r.reasons.map((x) => x.points)).toEqual([50, 20, 30, 15]);
  });
});

describe("urgencyBand", () => {
  it("maps scores to bands at the thresholds", async () => {
    const { urgencyBand } = await import("./urgency");
    expect(urgencyBand(0)).toBe("low");
    expect(urgencyBand(19)).toBe("low");
    expect(urgencyBand(20)).toBe("medium");
    expect(urgencyBand(49)).toBe("medium");
    expect(urgencyBand(50)).toBe("high");
  });
});

describe("claimUrgency", () => {
  it("matches urgencyScore on the same claim fields and adds the band", async () => {
    const { claimUrgency } = await import("./urgency");
    const claim = { status: "submitted" as const, injured: true, drivable: false, policeReportFiled: true, incidentAt: ago(10).toISOString(), updatedAt: ago(3).toISOString() };
    const direct = urgencyScore({ ...base, ...claim, incidentAt: ago(10), lastChangeAt: ago(3) }, NOW);
    const r = claimUrgency(claim, NOW);
    expect(r.score).toBe(direct.score);
    expect(r.reasons).toEqual(direct.reasons);
    expect(r.band).toBe("high");
  });
});

describe("claimant super urgent (D-31)", () => {
  it("adds 30 points with a clear reason, and nothing once the claim is closed", async () => {
    const { urgencyScore, urgencyBand } = await import("./urgency");
    const base = { status: "submitted" as const, injured: false, drivable: true, policeReportFiled: true, incidentAt: NOW, lastChangeAt: NOW };
    const u = urgencyScore({ ...base, claimantUrgent: true }, NOW);
    expect(u.reasons.map((r) => r.code)).toContain("claimant_urgent");
    expect(urgencyBand(u.score)).toBe("medium"); // alone it is Medium
    expect(urgencyBand(urgencyScore({ ...base, claimantUrgent: true, drivable: false }, NOW).score)).toBe("high"); // with another reason, High
    expect(urgencyScore({ ...base, status: "approved", claimantUrgent: true }, NOW).score).toBe(0);
  });
});
