/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending)
 */
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/auth/session";
import { apiHandler, json } from "@/server/http";

// Sign-out only (D-23). Sign-in moved to POST /api/auth/login, which checks a password.
// The old password-less POST was removed, so no one can sign in as another user without the password.

export const DELETE = apiHandler(async () => {
  (await cookies()).delete(SESSION_COOKIE);
  return json({ ok: true });
});
