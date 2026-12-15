/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-26
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { claimFor, forClaimant } from "./claimView";
import type { Claim } from "../core/types";

const claim = {
  id: "TN-1001", claimantId: "aina", claimantName: "Aina", assigneeId: "meiling", assigneeName: "Mei Ling", status: "in_review",
  duplicateOf: "TN-1000", aiHint: { priority: "high", summary: "x", missingInfo: [], source: "mock" }, keywordHits: ["hospital"],
} as unknown as Claim;

describe("forClaimant", () => {
  it("drops the staff-only fields and keeps the rest", () => {
    const v = forClaimant(claim) as Record<string, unknown>;
    for (const k of ["duplicateOf", "aiHint", "keywordHits", "assigneeId"]) expect(k in v, k).toBe(false);
    expect(v).toMatchObject({ id: "TN-1001", claimantId: "aina", assigneeName: "Mei Ling", status: "in_review" });
  });
  it("claimFor trims for a claimant and not for staff", () => {
    expect("duplicateOf" in claimFor({ role: "claimant" }, claim)).toBe(false);
    expect(claimFor({ role: "officer" }, claim)).toBe(claim);
    expect(claimFor({ role: "manager" }, claim)).toBe(claim);
  });
});
