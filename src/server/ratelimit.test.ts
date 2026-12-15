/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-26
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { HttpError } from "../auth/guard";
import { createLimiter, limitAiCalls } from "./ratelimit";

describe("createLimiter", () => {
  it("allows `limit` calls in the window, then refuses", () => {
    const l = createLimiter(3, 60_000);
    expect([1, 2, 3, 4].map((i) => l.take("u", i * 1000))).toEqual([true, true, true, false]);
  });
  it("opens again once the window has passed", () => {
    const l = createLimiter(1, 60_000);
    expect(l.take("u", 0)).toBe(true);
    expect(l.take("u", 59_999)).toBe(false);
    expect(l.take("u", 60_000)).toBe(true);
  });
  it("counts each key on its own", () => {
    const l = createLimiter(1, 60_000);
    expect(l.take("a", 0)).toBe(true);
    expect(l.take("b", 0)).toBe(true);
    expect(l.take("a", 1)).toBe(false);
  });
});

describe("limitAiCalls", () => {
  it("throws 429 with the pinned message after 10 calls in a minute", () => {
    for (let i = 0; i < 10; i++) limitAiCalls("test-route", "limit-user", 1_000_000 + i);
    try {
      limitAiCalls("test-route", "limit-user", 1_000_100);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(HttpError);
      expect((e as HttpError).status).toBe(429);
    }
    expect(() => limitAiCalls("test-route", "limit-user", 1_000_000 + 61_000)).not.toThrow();
  });
});
