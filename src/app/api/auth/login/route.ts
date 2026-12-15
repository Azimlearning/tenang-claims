/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { HttpError } from "@/auth/guard";
import { SESSION_COOKIE, SESSION_MAX_AGE_S, signSession } from "@/auth/session";
import { hashPassword, verifyPassword } from "@/auth/password";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";

// Password sign-in (D-23). Wrong username and wrong password give the same answer, and a dummy hash is checked
// for unknown users so the response time doesn't reveal which usernames exist. Every attempt is logged (D-24).

const Body = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(200),
});

const DUMMY_HASH = hashPassword(randomBytes(16).toString("hex"));

export const POST = apiHandler(async (req: Request) => {
  const { username, password } = await parseBody(req, Body);
  const store = getStore();
  const stored = store.getPasswordHash(username);
  const ok = verifyPassword(password, stored ?? DUMMY_HASH) && stored !== null;
  const user = ok ? store.getUser(username) : null;
  store.recordAuthEvent(username, user?.id ?? null, user ? "login_ok" : "login_failed");
  if (!user) throw new HttpError(401, "Wrong username or password.");
  // S-12: `secure` only in production builds, so the local demo over http (`npm run dev`) still signs in.
  // The cookie value carries its own expiry and the user's sign-out counter (S-03).
  (await cookies()).set(SESSION_COOKIE, signSession(user.id, store.getSessionEpoch(user.id) ?? 0), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE_S, secure: process.env.NODE_ENV === "production",
  });
  return json({ user });
});
