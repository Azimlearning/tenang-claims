/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { makeClaim, makeHistory, NOW } from "../genui/testkit";
import { buildPins, extractNumbers } from "./pins";
import { t } from "../i18n/en";

describe("buildPins", () => {
  it("is pure: same inputs give identical output", () => {
    const c = makeClaim("info_requested");
    expect(buildPins(c, makeHistory("info_requested"), NOW)).toEqual(buildPins(c, makeHistory("info_requested"), NOW));
  });

  it("tracker steps mark reached and current", () => {
    const p = buildPins(makeClaim("info_requested"), makeHistory("info_requested"), NOW);
    expect(p.steps.map((s) => [s.status, s.reached, s.current])).toEqual([
      ["submitted", true, false], ["in_review", true, false], ["info_requested", true, true], ["approved", false, false],
    ]);
  });
  it("a rejected claim ends the tracker on Rejected", () => {
    const p = buildPins(makeClaim("rejected"), makeHistory("rejected"), NOW);
    expect(p.steps.at(-1)).toMatchObject({ status: "rejected", reached: true, current: true });
  });

  it("holder and open question while waiting on the claimant", () => {
    const p = buildPins(makeClaim("info_requested"), makeHistory("info_requested"), NOW);
    expect(p.holder).toEqual({ kind: "you", label: "Waiting on: You" });
    expect(p.openQuestion).toBe("Please upload a photo of the other car's number plate.");
    expect(p.claimantActions).toEqual(["Answer the officer's question"]);
    expect(p.holderDueAt).not.toBeNull();
    expect(p.deadlines.map((d) => d.key)).toEqual(["police", "kfk", "reply"]);
  });
  it("no reply deadline or question outside Info Requested", () => {
    const p = buildPins(makeClaim("in_review"), makeHistory("in_review"), NOW);
    expect(p.deadlines.map((d) => d.key)).toEqual(["police", "kfk"]);
    expect(p.openQuestion).toBeNull();
    expect(p.holderDueAt).toBeNull();
    expect(p.claimantActions).toEqual([]);
  });

  it("police deadline: 24 h from the incident, counts down, done when filed or closed", () => {
    const open = buildPins(makeClaim("in_review"), makeHistory("in_review"), NOW).deadlines[0];
    expect(open).toMatchObject({ key: "police", ruleText: t("rule.police"), countdown: "4 h 0 min left", overdue: false, done: false });
    expect(buildPins(makeClaim("in_review", { policeReportFiled: true }), makeHistory("in_review"), NOW).deadlines[0]).toMatchObject({ done: true, countdown: "done" });
    expect(buildPins(makeClaim("approved"), makeHistory("approved"), NOW).deadlines[0].done).toBe(true);
  });
  it("overdue police report is flagged", () => {
    const late = makeClaim("in_review", { incidentAt: new Date(NOW.getTime() - 30 * 3600_000).toISOString() });
    expect(buildPins(late, makeHistory("in_review"), NOW).deadlines[0]).toMatchObject({ overdue: true, countdown: "overdue by 6 h 0 min" });
  });

  it("formats money and lists pinned documents and legal text", () => {
    const p = buildPins(makeClaim(), makeHistory("info_requested"), NOW);
    expect(p.estimate).toBe("RM 1,450.50");
    expect(p.legal).toContain(t("legal.noPromise"));
    expect(p.requiredDocuments).toHaveLength(4);
    expect(p.towWarning?.title).toBe(t("tow.title"));
  });

  it("numbers lists every number in pinned text, so the guard can allow them", () => {
    const p = buildPins(makeClaim(), makeHistory("info_requested"), NOW);
    for (const n of ["24", "7", "1001", "1450.50"]) expect(p.numbers).toContain(n);
    expect(p.numbers).not.toContain("3");
  });
});

describe("extractNumbers", () => {
  it("strips thousands commas and keeps decimals", () => expect(extractNumbers("RM 50,000 and 3 days and 1.5")).toEqual(["50000", "3", "1.5"]));
});
