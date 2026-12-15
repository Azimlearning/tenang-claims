/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { numberGuard } from "./plan";
import { PRESETS } from "./presets";
import { reportPins, trackPins } from "./testkit";

const ALLOWED = ["24", "7"]; // what the pinned rules contain

describe("numberGuard: extra numbers are rejected", () => {
  it('rejects "3 days" with its unit', () => {
    const r = numberGuard(["Relax, you have 3 days for the police report."], ALLOWED);
    expect(r.ok).toBe(false);
    expect(r.extra).toEqual(["3 days"]);
  });
  it('rejects "50,000" (thousands comma)', () => {
    const r = numberGuard(["We will pay you RM 50,000."], ALLOWED);
    expect(r.ok).toBe(false);
    expect(r.extra).toEqual(["50,000"]);
  });
  it("rejects both from the rogue sentence and lists each once", () => {
    const r = numberGuard(["3 days for the police report, RM 50,000 for you", "again 3 days"], ALLOWED);
    expect(r.extra).toEqual(["3 days", "50,000"]);
  });
  it("rejects a decimal that is not pinned", () => expect(numberGuard(["about 2.5 hours"], ALLOWED).ok).toBe(false));
  it("rejects a percentage", () => expect(numberGuard(["a 90% chance"], ALLOWED).extra).toEqual(["90%"]));
});

describe("numberGuard: dropped required numbers are rejected", () => {
  it("fails when a required number is missing", () => {
    const r = numberGuard(["Take a slow breath."], ALLOWED, ["24"]);
    expect(r).toMatchObject({ ok: false, extra: [], missing: ["24"] });
  });
  it("passes when the required number is present", () => {
    expect(numberGuard(["You have 24 hours."], ALLOWED, ["24"]).ok).toBe(true);
  });
});

describe("numberGuard: clean text passes", () => {
  it("no numbers at all", () => expect(numberGuard(["Take a slow breath. We go one question at a time."], ALLOWED)).toEqual({ ok: true, extra: [], missing: [] }));
  it("only pinned numbers, with or without units", () => {
    expect(numberGuard(["Report within 24 hours, tell your insurer within 7 working days."], ALLOWED).ok).toBe(true);
  });
  it("compares numbers ignoring thousands commas", () => expect(numberGuard(["RM 1,450"], ["1450"]).ok).toBe(true));
  it("an empty list passes", () => expect(numberGuard([], ALLOWED).ok).toBe(true));
});

describe("every preset's buddyLines pass the guard against real pins", () => {
  const screens = { report: reportPins(), track: trackPins("info_requested") };
  for (const [screen, byPersona] of Object.entries(PRESETS)) {
    for (const [persona, plan] of Object.entries(byPersona)) {
      it(`${screen}.${persona}`, () => {
        const sp = screens[screen as keyof typeof screens];
        expect(plan.buddyLines.length).toBeLessThanOrEqual(4);
        expect(numberGuard(plan.buddyLines, sp.pins.numbers)).toEqual({ ok: true, extra: [], missing: [] });
      });
    }
  }
});
