/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { checkClaimAgainstPolicies, coverLabels, quote, type Policy } from "./policy";

const pol = (over: Partial<Policy>): Policy => ({
  id: "PL-1", claimantId: "aina", line: "vehicle", coverIds: [], sumInsuredSen: 10000000, monthlySen: 100000,
  status: "active", startsAt: "2026-12-15T00:00:00.000Z", createdAt: "2026-12-15T00:00:00.000Z", ...over,
});

describe("quote (D-31)", () => {
  it("base cover alone is the base sum and payment", () => {
    expect(quote("vehicle", [])).toMatchObject({ sumRm: 100000, monthlyRm: 120, sumInsuredSen: 10000000 });
  });
  it("all car covers total RM 200,000 insured and RM 300 a month", () => {
    expect(quote("vehicle", ["collision", "theft", "windscreen"])).toMatchObject({ sumRm: 200000, monthlyRm: 300, monthlySen: 30000 });
  });
  it("every home cover insures more than every car cover", () => {
    const home = quote("property", ["break_in", "fire", "water", "storm"])!;
    expect(home.sumRm).toBeGreaterThan(quote("vehicle", ["collision", "theft", "windscreen"])!.sumRm);
  });
  it("an unknown cover id or a cover from the other line is refused", () => {
    expect(quote("vehicle", ["fire"])).toBeNull();
    expect(quote("vehicle", ["nope"])).toBeNull();
  });
  it("a duplicate cover id counts once", () => {
    expect(quote("vehicle", ["theft", "theft"])).toEqual(quote("vehicle", ["theft"]));
  });
  it("labels the chosen covers", () => {
    expect(coverLabels("vehicle", ["theft"])).toEqual(["Theft and break-in"]);
  });
});

describe("checkClaimAgainstPolicies (D-31)", () => {
  it("refuses a claimant with no active policy for the line", () => {
    const r = checkClaimAgainstPolicies([pol({ line: "property" })], "vehicle", "collision", null);
    expect(r).toMatchObject({ ok: false });
  });
  it("refuses an incident the policy does not cover", () => {
    const r = checkClaimAgainstPolicies([pol({ coverIds: ["theft"] })], "vehicle", "collision", null);
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining("collision and accident damage") });
  });
  it("refuses an estimate above the insured amount", () => {
    const r = checkClaimAgainstPolicies([pol({ coverIds: ["collision"], sumInsuredSen: 15000000 })], "vehicle", "collision", 15000001);
    expect(r).toMatchObject({ ok: false, message: expect.stringContaining("RM 150,000.00") });
  });
  it("allows an estimate equal to the insured amount", () => {
    expect(checkClaimAgainstPolicies([pol({ coverIds: ["collision"], sumInsuredSen: 15000000 })], "vehicle", "collision", 15000000)).toEqual({ ok: true });
  });
  it("uses the policy that covers the incident, not a bigger one that does not", () => {
    const policies = [pol({ id: "PL-1", coverIds: ["theft"], sumInsuredSen: 90000000 }), pol({ id: "PL-2", coverIds: ["collision"], sumInsuredSen: 10000000 })];
    expect(checkClaimAgainstPolicies(policies, "vehicle", "collision", 20000000)).toMatchObject({ ok: false });
  });
  it("'other' only needs an active policy for the line", () => {
    expect(checkClaimAgainstPolicies([pol({ coverIds: [] })], "vehicle", "other", 5000000)).toEqual({ ok: true });
  });
});
