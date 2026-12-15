/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending)
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getStore } from "../db/store";
import type { User } from "../core/types";

// Demo sign-in (D-11, D-23): the cookie holds "<userId>.<expMs>.<epoch>.<hmac>" signed with node:crypto (D-40, S-03).
// expMs is an absolute expiry (7 days) and epoch is a per-user number kept in the users table: signing out bumps it,
// so a copied cookie stops working. The MAC covers the first three parts. Old two-part cookies are simply invalid.
// Expiry uses the real wall clock on purpose: the demo fast-forward clock must not log everybody out.

export const SESSION_COOKIE = "tenang_session";
export const SESSION_MAX_AGE_S = 60 * 60 * 24 * 7;

const g = globalThis as unknown as { __tenangSecret?: string };
function secret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  // ASSUMED (A-05): with no SESSION_SECRET, use a random per-process secret so a clean clone runs.
  if (!g.__tenangSecret) {
    g.__tenangSecret = randomBytes(32).toString("hex");
    console.warn("[tenang] SESSION_SECRET not set: using a random per-process secret (sessions reset on restart).");
  }
  return g.__tenangSecret;
}

const mac = (payload: string): Buffer => createHmac("sha256", secret()).update(payload).digest();

export function signSession(userId: string, epoch: number, nowMs: number = Date.now()): string {
  const payload = `${userId}.${nowMs + SESSION_MAX_AGE_S * 1000}.${epoch}`;
  return `${payload}.${mac(payload).toString("hex")}`;
}

/** Checks the signature and the expiry only. The caller still compares `epoch` with the user's current epoch. */
export function verifySession(value: string | undefined, nowMs: number = Date.now()): { userId: string; epoch: number } | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length < 4) return null; // a user id may itself contain dots, so read the three fixed parts from the right
  const hex = parts[parts.length - 1];
  if (!/^[0-9a-f]{64}$/.test(hex)) return null; // S-16: lower-case hex of the right length only, before decoding
  const epochStr = parts[parts.length - 2];
  const expStr = parts[parts.length - 3];
  const userId = parts.slice(0, -3).join(".");
  if (!userId || !/^\d{1,15}$/.test(epochStr) || !/^\d{1,15}$/.test(expStr)) return null;
  const given = Buffer.from(hex, "hex");
  const expected = mac(`${userId}.${expStr}.${epochStr}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  if (nowMs > Number(expStr)) return null;
  return { userId, epoch: Number(epochStr) };
}

/** The signed-in user, or null. Works in Server Components and Route Handlers. */
export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const s = verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!s) return null;
  const store = getStore();
  // Signed-out cookies carry an old epoch (S-03).
  return store.getSessionEpoch(s.userId) === s.epoch ? store.getUser(s.userId) : null;
}
