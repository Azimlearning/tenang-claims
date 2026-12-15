/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending)
 */
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/auth/session";
import { getStore } from "@/db/store";
import { apiHandler, json } from "@/server/http";

// Sign-out only (D-23). Sign-in moved to POST /api/auth/login, which checks a password.
// The old password-less POST was removed, so no one can sign in as another user without the password.

// S-03: a valid cookie is also revoked on the server (the user's sign-out counter goes up), so a copy of it stops working.
// Signing out ends every session of that user, on every device.
export const DELETE = apiHandler(async () => {
  const jar = await cookies();
  const s = verifySession(jar.get(SESSION_COOKIE)?.value);
  const store = getStore();
  if (s && store.getSessionEpoch(s.userId) === s.epoch) store.bumpSessionEpoch(s.userId);
  jar.delete(SESSION_COOKIE);
  return json({ ok: true });
});
