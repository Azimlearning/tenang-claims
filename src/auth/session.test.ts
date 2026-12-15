/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() })); // only currentUser() needs it

let sign: typeof import("./session").signSession;
let verify: typeof import("./session").verifySession;
beforeAll(async () => {
  process.env.SESSION_SECRET = "test-secret-not-real";
  ({ signSession: sign, verifySession: verify } = await import("./session"));
});

describe("session cookie", () => {
  it("round-trips a user id", () => expect(verify(sign("u-aina"))).toBe("u-aina"));
  it("looks like <userId>.<hex mac>", () => expect(sign("u-aina")).toMatch(/^u-aina\.[0-9a-f]{64}$/));
  it("is deterministic for one secret", () => expect(sign("u-aina")).toBe(sign("u-aina")));

  it("rejects a tampered MAC", () => {
    const c = sign("u-aina");
    const flipped = c.slice(0, -1) + (c.endsWith("0") ? "1" : "0");
    expect(verify(flipped)).toBeNull();
  });
  it("rejects a swapped user id (privilege escalation attempt)", () => {
    const mac = sign("u-aina").split(".")[1];
    expect(verify(`u-meiling.${mac}`)).toBeNull();
  });
  it("rejects a truncated or non-hex MAC and junk", () => {
    const c = sign("u-aina");
    for (const bad of [c.slice(0, -2), `${c}00`, "u-aina.zzzz", "u-aina.", "u-aina", ".abc", "", undefined]) {
      expect(verify(bad), String(bad)).toBeNull();
    }
  });
  it("rejects a cookie signed with another secret", async () => {
    const c = sign("u-aina");
    process.env.SESSION_SECRET = "a-different-secret";
    expect(verify(c)).toBeNull();
    process.env.SESSION_SECRET = "test-secret-not-real";
    expect(verify(c)).toBe("u-aina");
  });
});
