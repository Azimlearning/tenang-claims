/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { z } from "zod";
import { requireRole } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";

// A claimant states their needs; personas come from these, never from age (D-10).

const Body = z.object({
  // plainWords is newer (J-17): clients that do not send it keep working and get "off".
  needs: z.strictObject({ bigText: z.boolean(), oneStep: z.boolean(), pictures: z.boolean(), hurry: z.boolean(), plainWords: z.boolean().default(false) }),
});

export const PUT = apiHandler(async (req: Request) => {
  const user = await requireRole("claimant");
  const { needs } = await parseBody(req, Body);
  const store = getStore();
  store.setNeeds(user.id, needs);
  return json({ user: store.getUser(user.id) });
});
