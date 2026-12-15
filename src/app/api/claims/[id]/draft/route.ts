/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { z } from "zod";
import { draftMessage } from "@/ai/draft";
import { HttpError, requireOwnerOrOfficer, requireRole } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";
import { limitAiCalls } from "@/server/ratelimit";

const Body = z.object({ kind: z.enum(["info_requested", "approved", "rejected"]) });

// AI-drafted message for the officer to edit and send as the reason. A human always sends it.
export const POST = apiHandler(async (req: Request, ctx: RouteContext<"/api/claims/[id]/draft">) => {
  const user = await requireRole("officer");
  const { id } = await ctx.params;
  const { kind } = await parseBody(req, Body);
  const claim = requireOwnerOrOfficer(user, getStore().getClaim(id));
  if (claim.assigneeId !== user.id) throw new HttpError(403, "Only the officer handling this claim can draft a message.");
  limitAiCalls("draft", user.id);
  return json({ draft: await draftMessage(kind, claim) });
});
