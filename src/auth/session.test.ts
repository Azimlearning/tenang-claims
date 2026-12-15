/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() })); // only currentUser() needs it

let sign: typeof import("./session").signSession;
let verify: typeof import("./session").verifySession;
let MAX_AGE_S: number;
const NOW = 1_800_000_000_000; // fixed wall clock for the tests
beforeAll(async () => {
  process.env.SESSION_SECRET = "test-secret-not-real";
  const m = await import("./session");
  ({ signSession: sign, verifySession: verify } = m);
  MAX_AGE_S = m.SESSION_MAX_AGE_S;
});

describe("session cookie", () => {
  it("round-trips a user id and epoch", () => expect(verify(sign("aina", 3, NOW), NOW)).toEqual({ userId: "aina", epoch: 3 }));
  it("looks like <userId>.<expMs>.<epoch>.<hex mac>", () =>
    expect(sign("aina", 0, NOW)).toMatch(new RegExp(`^aina\\.${NOW + MAX_AGE_S * 1000}\\.0\\.[0-9a-f]{64}$`)));
  it("is deterministic for one secret and time", () => expect(sign("aina", 0, NOW)).toBe(sign("aina", 0, NOW)));
  it("keeps a user id that contains dots", () => expect(verify(sign("a.b", 1, NOW), NOW)).toEqual({ userId: "a.b", epoch: 1 }));

  it("expires after the max age", () => {
    const c = sign("aina", 0, NOW);
    expect(verify(c, NOW + MAX_AGE_S * 1000)).not.toBeNull();
    expect(verify(c, NOW + MAX_AGE_S * 1000 + 1)).toBeNull();
  });
  it("rejects a tampered MAC", () => {
    const c = sign("aina", 0, NOW);
    const flipped = c.slice(0, -1) + (c.endsWith("0") ? "1" : "0");
    expect(verify(flipped, NOW)).toBeNull();
  });
  it("rejects a swapped user id (privilege escalation attempt)", () => {
    const [, exp, epoch, mac] = sign("aina", 0, NOW).split(".");
    expect(verify(`meiling.${exp}.${epoch}.${mac}`, NOW)).toBeNull();
  });
  it("rejects a raised expiry or a changed epoch", () => {
    const [id, exp, epoch, mac] = sign("aina", 0, NOW).split(".");
    expect(verify(`${id}.${Number(exp) + 1}.${epoch}.${mac}`, NOW)).toBeNull();
    expect(verify(`${id}.${exp}.1.${mac}`, NOW)).toBeNull();
  });
  it("rejects an old two-part cookie, a bad MAC and junk", () => {
    const c = sign("aina", 0, NOW);
    const mac = c.split(".")[3];
    for (const bad of [`aina.${mac}`, c.slice(0, -2), `${c}00`, c.toUpperCase(), "aina.1.0.zzzz", "aina", ".abc", "", undefined]) {
      expect(verify(bad, NOW), String(bad)).toBeNull();
    }
  });
  it("rejects a cookie signed with another secret", () => {
    const c = sign("aina", 0, NOW);
    process.env.SESSION_SECRET = "a-different-secret";
    expect(verify(c, NOW)).toBeNull();
    process.env.SESSION_SECRET = "test-secret-not-real";
    expect(verify(c, NOW)).toEqual({ userId: "aina", epoch: 0 });
  });
});
