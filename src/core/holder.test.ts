/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { holderFor, waitingOnOfficer } from "./holder";

// Brief §5 holder table.
describe("holderFor", () => {
  it("Submitted → officer, unassigned", () => {
    expect(holderFor("submitted", null)).toMatchObject({ kind: "officer", label: expect.stringContaining("not assigned") });
  });
  it("In Review → the assignee by name", () => {
    expect(holderFor("in_review", "Officer Mei Ling")).toEqual({ kind: "officer", label: "Waiting on: Officer Mei Ling" });
  });
  it("In Review without a name still says officer", () => expect(holderFor("in_review", null).kind).toBe("officer"));
  it("Info Requested → You", () => expect(holderFor("info_requested", "Officer Mei Ling")).toEqual({ kind: "you", label: "Waiting on: You" }));
  it.each(["approved", "rejected"] as const)("%s → nobody", (s) => expect(holderFor(s, "x").kind).toBe("nobody"));
});

describe("waitingOnOfficer", () => {
  it("true only for submitted and in_review", () => {
    expect(["submitted", "in_review", "info_requested", "approved", "rejected"].map((s) => waitingOnOfficer(s as never))).toEqual([true, true, false, false, false]);
  });
});
