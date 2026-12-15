/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password hashing (D-23)", () => {
  it("verifies the right password", () => {
    const h = hashPassword("demo1234");
    expect(verifyPassword("demo1234", h)).toBe(true);
  });

  it("rejects a wrong password", () => {
    const h = hashPassword("demo1234");
    expect(verifyPassword("demo1235", h)).toBe(false);
  });

  it("salts each hash, so the same password gives different stored values", () => {
    expect(hashPassword("demo1234")).not.toBe(hashPassword("demo1234"));
  });

  it("never stores the plain password", () => {
    expect(hashPassword("demo1234")).not.toContain("demo1234");
  });

  it("rejects malformed stored values without throwing", () => {
    expect(verifyPassword("x", "not-a-hash")).toBe(false);
    expect(verifyPassword("x", "scrypt$zz$zz")).toBe(false);
  });
});
