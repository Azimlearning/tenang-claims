/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
import { describe, it, expect } from "vitest";
import { chainHash, GENESIS } from "./chain";

describe("chainHash (D-24)", () => {
  const key = "test-key";

  it("is deterministic for the same key, fields and previous hash", () => {
    const a = chainHash(key, ["TN-1", "u-1", "submitted", "in_review", null, "2026-12-15T00:00:00Z"], GENESIS);
    const b = chainHash(key, ["TN-1", "u-1", "submitted", "in_review", null, "2026-12-15T00:00:00Z"], GENESIS);
    expect(a).toBe(b);
  });

  it("changes when any field changes", () => {
    const base = chainHash(key, ["TN-1", "u-1", "submitted", "in_review", null, "t"], GENESIS);
    expect(chainHash(key, ["TN-1", "u-1", "submitted", "approved", null, "t"], GENESIS)).not.toBe(base);
    expect(chainHash(key, ["TN-1", "u-1", "submitted", "in_review", "x", "t"], GENESIS)).not.toBe(base);
  });

  it("changes when the previous hash changes", () => {
    const f = ["TN-1", "u-1", null, "submitted", null, "t"];
    expect(chainHash(key, f, GENESIS)).not.toBe(chainHash(key, f, "other"));
  });

  it("distinguishes null from the text 'null'", () => {
    expect(chainHash(key, ["a", null], GENESIS)).not.toBe(chainHash(key, ["a", "null"], GENESIS));
  });

  it("does not let a separator inside a value fake a field boundary", () => {
    expect(chainHash(key, ["a|b", "c"], GENESIS)).not.toBe(chainHash(key, ["a", "b|c"], GENESIS));
  });

  it("depends on the key", () => {
    const f = ["TN-1", "u-1", null, "submitted", null, "t"];
    expect(chainHash("k1", f, GENESIS)).not.toBe(chainHash("k2", f, GENESIS));
  });
});
