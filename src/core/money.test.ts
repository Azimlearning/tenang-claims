/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { formatSen, parseRinggitToSen } from "./money";

describe("formatSen (integer sen → text at the edge)", () => {
  it.each([
    [145050, "RM 1,450.50"],
    [0, "RM 0.00"],
    [5, "RM 0.05"],
    [100, "RM 1.00"],
    [850000, "RM 8,500.00"],
    [-1250, "-RM 12.50"],
  ])("%i → %s", (sen, text) => expect(formatSen(sen)).toBe(text));
  it("null or undefined → Not given", () => {
    expect(formatSen(null)).toBe("Not given");
    expect(formatSen(undefined)).toBe("Not given");
  });
});

describe("parseRinggitToSen", () => {
  it.each([
    ["1,450.50", 145050],
    ["1450", 145000],
    ["RM 12.5", 1250],
    ["rm12", 1200],
    ["0.05", 5],
    [" 99 ", 9900],
  ])("%s → %i", (input, sen) => expect(parseRinggitToSen(input)).toBe(sen));
  it.each(["", "   ", "abc", "12.345", "-5", "1.2.3", "RM"])("rejects %j", (input) => expect(parseRinggitToSen(input)).toBeNull());
  it("round-trips through formatSen", () => expect(formatSen(parseRinggitToSen("2,300.07"))).toBe("RM 2,300.07"));
});
