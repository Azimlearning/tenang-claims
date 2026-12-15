/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending)
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getStore } from "../db/store";
import type { User } from "../core/types";

// Demo sign-in (D-11): pick a seeded user; the cookie holds "<userId>.<hmac>" signed with node:crypto.
// This is demo auth, not production auth (no passwords).

export const SESSION_COOKIE = "tenang_session";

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

export function signSession(userId: string): string {
  const mac = createHmac("sha256", secret()).update(userId).digest("hex");
  return `${userId}.${mac}`;
}

export function verifySession(value: string | undefined): string | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot < 1) return null;
  const userId = value.slice(0, dot);
  const given = Buffer.from(value.slice(dot + 1), "hex");
  const expected = createHmac("sha256", secret()).update(userId).digest();
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return userId;
}

/** The signed-in user, or null. Works in Server Components and Route Handlers. */
export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const id = verifySession(jar.get(SESSION_COOKIE)?.value);
  return id ? getStore().getUser(id) : null;
}
