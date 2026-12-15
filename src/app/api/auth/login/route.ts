/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { HttpError } from "@/auth/guard";
import { SESSION_COOKIE, signSession } from "@/auth/session";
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
  // ASSUMED: no `secure` flag so a local `next start` over http still works; httpOnly + sameSite=lax are set.
  (await cookies()).set(SESSION_COOKIE, signSession(user.id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return json({ user });
});
