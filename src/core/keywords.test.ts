/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { raiseFlags, scanKeywords } from "./keywords";

describe("scanKeywords", () => {
  it("finds injury words", () => {
    expect(scanKeywords("Passenger was taken to hospital").injured).toBe(true);
    expect(scanKeywords("Driver is injured").injured).toBe(true);
    expect(scanKeywords("an ambulance came").matched).toContain("ambulance");
  });
  it("finds not-drivable words", () => {
    for (const text of ["car was towed", "it is a write-off", "total loss", "I can't drive it", "engine caught fire", "not drivable"]) {
      expect(scanKeywords(text).notDrivable, text).toBe(true);
    }
  });
  it("finds nothing in a calm description", () => {
    expect(scanKeywords("Small scratch on the rear bumper.")).toEqual({ injured: false, notDrivable: false, matched: [] });
  });
});

describe("raiseFlags is raise-only (D-16)", () => {
  const none = { injured: false, notDrivable: false, matched: [] };
  it("keywords turn flags on", () => {
    expect(raiseFlags({ injured: false, drivable: true }, { injured: true, notDrivable: true, matched: [] })).toEqual({ injured: true, drivable: false });
  });
  it("keywords never turn a ticked flag off", () => {
    expect(raiseFlags({ injured: true, drivable: false }, none)).toEqual({ injured: true, drivable: false });
  });
  it("no keywords and no ticks leaves everything calm", () => {
    expect(raiseFlags({ injured: false, drivable: true }, none)).toEqual({ injured: false, drivable: true });
  });
});
