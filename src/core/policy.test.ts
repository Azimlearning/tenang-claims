/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { checkClaimAgainstPolicy, hasCoverFlag, policyStatus, type PolicyCheckInput } from "./policy";
import type { Policy } from "./types";

const NOW = new Date("2026-12-15T04:00:00Z"); // 15 Dec 2026, 12:00 Malaysia time
const car: Policy = {
  id: "p-car", holderId: "u1", policyNo: "TST-CAR-1", line: "vehicle", plan: "comprehensive", plate: "TST 1234", address: "",
  startsAt: "2026-01-01", endsAt: "2027-06-30", sumInsuredSen: 5_000_000, excessSen: 40_000, addOns: [],
};
const home: Policy = {
  id: "p-home", holderId: "u1", policyNo: "TST-HME-1", line: "property", plan: "houseowner", plate: "", address: "No. 1, Jalan Ujian",
  startsAt: "2026-01-01", endsAt: "2027-06-30", sumInsuredSen: 30_000_000, excessSen: 100_000, addOns: [],
};
const ok: PolicyCheckInput = { what: "collision", incidentAt: "2026-12-14T04:00:00Z", estimatedSen: 100_000 };
const codes = (p: Policy, i: Partial<PolicyCheckInput>) => checkClaimAgainstPolicy(p, { ...ok, ...i }, NOW).flags.map((f) => f.code);

describe("checkClaimAgainstPolicy errors", () => {
  it("is clean for a covered, in-period claim", () => {
    expect(checkClaimAgainstPolicy(car, ok, NOW)).toEqual({ errors: [], flags: [] });
  });
  it("refuses a date before the policy starts, naming the policy and period", () => {
    const r = checkClaimAgainstPolicy(car, { ...ok, incidentAt: "2025-12-31T10:00:00Z" }, NOW);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0].field).toBe("incidentAt");
    expect(r.errors[0].message).toContain("TST-CAR-1");
    expect(r.errors[0].message).toContain("1 Jan 2026");
  });
  it("refuses a date after the policy ended", () => {
    const ended = { ...car, endsAt: "2026-12-01" };
    expect(checkClaimAgainstPolicy(ended, ok, NOW).errors[0]?.field).toBe("incidentAt");
  });
  it("counts the first and last day of the period as inside it (Malaysia time)", () => {
    // 2026-01-01 00:30 Malaysia time is 2025-12-31 16:30 UTC.
    expect(checkClaimAgainstPolicy(car, { ...ok, incidentAt: "2025-12-31T16:30:00Z" }, NOW).errors).toEqual([]);
  });
  it("refuses a time in the future", () => {
    expect(checkClaimAgainstPolicy(car, { ...ok, incidentAt: "2026-12-15T05:00:00Z" }, NOW).errors[0]?.message).toMatch(/future/);
  });
  it("refuses an incident type of the other line", () => {
    expect(checkClaimAgainstPolicy(car, { ...ok, what: "house_fire" }, NOW).errors[0]?.field).toBe("what");
  });
});

describe("checkClaimAgainstPolicy flags", () => {
  it("flags a type the plan does not list (third-party plan, own-car damage)", () => {
    expect(codes({ ...car, plan: "third_party" }, {})).toEqual(["not_in_plan"]);
  });
  it("does not flag theft under third-party, fire and theft", () => {
    expect(codes({ ...car, plan: "third_party_fire_theft" }, { what: "theft" })).toEqual([]);
  });
  it("flags break-in under the houseowner plan, not under the householder plan", () => {
    expect(codes(home, { what: "break_in" })).toEqual(["not_in_plan"]);
    expect(codes({ ...home, plan: "householder" }, { what: "break_in" })).toEqual([]);
  });
  it("flags flood without the flood add-on, and not with it", () => {
    expect(codes(home, { what: "flood_water" })).toEqual(["needs_add_on"]);
    expect(codes({ ...home, addOns: ["flood"] }, { what: "flood_water" })).toEqual([]);
  });
  it("flags an estimate above the sum insured, with the amount formatted from sen", () => {
    const r = checkClaimAgainstPolicy(car, { ...ok, estimatedSen: 5_000_001 }, NOW);
    expect(r.flags.map((f) => f.code)).toEqual(["over_sum_insured"]);
    expect(r.flags[0].text).toContain("RM 50,000.00");
  });
  it("gives an information-only flag when the policy ends within 30 days", () => {
    const r = checkClaimAgainstPolicy({ ...car, endsAt: "2027-01-10" }, ok, NOW);
    expect(r.flags).toMatchObject([{ code: "expiring_soon", severity: "info" }]);
    expect(hasCoverFlag(r.flags)).toBe(false);
  });
  it("warning flags count as cover flags", () => {
    expect(hasCoverFlag(checkClaimAgainstPolicy({ ...car, plan: "third_party" }, ok, NOW).flags)).toBe(true);
  });
});

describe("policyStatus", () => {
  it("is active, ended or upcoming by Malaysia day", () => {
    expect(policyStatus(car, NOW)).toBe("active");
    expect(policyStatus({ ...car, endsAt: "2026-12-14" }, NOW)).toBe("ended");
    expect(policyStatus({ ...car, startsAt: "2026-12-16" }, NOW)).toBe("upcoming");
  });
});
