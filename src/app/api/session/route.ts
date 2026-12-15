/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { cookies } from "next/headers";
import { z } from "zod";
import { HttpError } from "@/auth/guard";
import { SESSION_COOKIE, signSession } from "@/auth/session";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";

// Demo sign-in (D-11): pick a seeded user. Anyone may call this; it is not production auth.

const Body = z.object({ userId: z.string().min(1).max(64) });

export const POST = apiHandler(async (req: Request) => {
  const { userId } = await parseBody(req, Body);
  const user = getStore().getUser(userId);
  if (!user) throw new HttpError(404, "Unknown user.");
  // ASSUMED: no `secure` flag so a local `next start` over http still works; httpOnly + sameSite=lax are set.
  (await cookies()).set(SESSION_COOKIE, signSession(user.id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return json({ user });
});

export const DELETE = apiHandler(async () => {
  (await cookies()).delete(SESSION_COOKIE);
  return json({ ok: true });
});
