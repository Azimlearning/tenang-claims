/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { z } from "zod";
import { requireRole } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";

// A claimant states their needs; personas come from these, never from age (D-10).

const Body = z.object({
  needs: z.strictObject({ bigText: z.boolean(), oneStep: z.boolean(), pictures: z.boolean(), hurry: z.boolean() }),
});

export const PUT = apiHandler(async (req: Request) => {
  const user = await requireRole("claimant");
  const { needs } = await parseBody(req, Body);
  const store = getStore();
  store.setNeeds(user.id, needs);
  return json({ user: store.getUser(user.id) });
});
