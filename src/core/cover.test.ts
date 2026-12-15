/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-25
 * Human review: — — (pending: dummy prices are fictional demo data, ASSUMED A-13)
 */
import { describe, expect, it } from "vitest";
import { coverLabels, planFor, quote } from "./cover";

describe("dummy quote", () => {
  it("base car cover alone", () => {
    expect(quote("vehicle", [])).toMatchObject({ sumInsuredSen: 10_000_000, monthlySen: 12_000 });
  });
  it("all car covers give the example total: RM 200,000 insured and RM 300 a month", () => {
    expect(quote("vehicle", ["collision", "theft", "windscreen"])).toMatchObject({ sumRm: 200_000, monthlyRm: 300, sumInsuredSen: 20_000_000, monthlySen: 30_000 });
  });
  it("the total moves with the covers chosen", () => {
    const two = quote("vehicle", ["collision", "theft"])!;
    const one = quote("vehicle", ["theft"])!;
    expect(two.sumInsuredSen).toBeGreaterThan(one.sumInsuredSen);
    expect(two.monthlySen).toBeGreaterThan(one.monthlySen);
  });
  it("property insured amount is higher than car", () => {
    expect(quote("property", [])!.sumRm).toBeGreaterThan(quote("vehicle", [])!.sumRm);
  });
  it("an unknown cover id is refused", () => {
    expect(quote("vehicle", ["jet_engine"])).toBeNull();
  });
  it("a duplicate cover id counts once", () => {
    expect(quote("vehicle", ["theft", "theft"])).toEqual(quote("vehicle", ["theft"]));
  });
});

describe("plan from covers", () => {
  it("car: collision gives comprehensive, theft gives third-party, fire and theft, nothing gives third-party", () => {
    expect(planFor("vehicle", ["collision", "theft"]).plan).toBe("comprehensive");
    expect(planFor("vehicle", ["theft"]).plan).toBe("third_party_fire_theft");
    expect(planFor("vehicle", ["windscreen"]).plan).toBe("third_party");
  });
  it("home: break-in gives householder, otherwise houseowner; water adds the flood add-on", () => {
    expect(planFor("property", ["break_in", "water"])).toEqual({ plan: "householder", addOns: ["flood"] });
    expect(planFor("property", ["fire"])).toEqual({ plan: "houseowner", addOns: [] });
  });
  it("labels follow the product order", () => {
    expect(coverLabels("vehicle", ["windscreen", "collision"])).toEqual(["Collision and accident damage", "Windscreen"]);
  });
});
