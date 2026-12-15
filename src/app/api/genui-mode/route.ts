/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { cookies } from "next/headers";
import { z } from "zod";
import { requireUser } from "@/auth/guard";
import { GENUI_MODES } from "@/genui/source";
import { apiHandler, json, parseBody } from "@/server/http";
import { GENUI_COOKIE } from "@/app/api/_lib/common";

const Body = z.object({ mode: z.enum(GENUI_MODES) });

// Header dev toggle (brief §6). The mode is a harmless preference, so the cookie is readable by the toggle.
export const PUT = apiHandler(async (req: Request) => {
  await requireUser();
  const { mode } = await parseBody(req, Body);
  (await cookies()).set(GENUI_COOKIE, mode, { sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return json({ mode });
});
