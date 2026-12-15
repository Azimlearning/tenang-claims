/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-26
 * Human review: — — (pending)
 */
import { HttpError } from "../auth/guard";
import { t } from "../i18n/en";

// A tiny in-memory sliding-window limiter for the routes that call an AI model (S-08, D-40). It lives in one server
// process and is reset by a restart: enough to stop a loop from running up cost in a demo, not a production control.
// `createLimiter` takes the time as an argument so it can be tested; it uses the real wall clock in the routes, not the
// demo fast-forward clock (that clock jumps by hours and would empty the window).

export interface Limiter {
  /** True and counted when the call is allowed; false when `key` already made `limit` calls inside the window. */
  take(key: string, nowMs: number): boolean;
}

export function createLimiter(limit: number, windowMs: number): Limiter {
  const calls = new Map<string, number[]>();
  return {
    take(key, nowMs) {
      const recent = (calls.get(key) ?? []).filter((at) => nowMs - at < windowMs);
      if (recent.length >= limit) {
        calls.set(key, recent);
        return false;
      }
      recent.push(nowMs);
      calls.set(key, recent);
      if (calls.size > 5000) for (const [k, v] of calls) if (v.every((at) => nowMs - at >= windowMs)) calls.delete(k);
      return true;
    },
  };
}

export const AI_CALLS_PER_MINUTE = 10;
const g = globalThis as unknown as { __tenangAiLimiter?: Limiter };

/** Call at the top of a route that triggers an AI call, after the guard. Throws 429 with pinned text. */
export function limitAiCalls(route: string, userId: string, nowMs: number = Date.now()): void {
  g.__tenangAiLimiter ??= createLimiter(AI_CALLS_PER_MINUTE, 60_000);
  if (!g.__tenangAiLimiter.take(`${route}:${userId}`, nowMs)) throw new HttpError(429, t("rate.err"));
}
