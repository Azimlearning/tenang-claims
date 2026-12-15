/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { z } from "zod";
import { HttpError, requireRole, requireOwnerOrOfficer } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";

const Body = z.object({ filed: z.boolean() });

// The claimant ticks "I have made the police report". Only the owner can.
export const POST = apiHandler(async (req: Request, ctx: RouteContext<"/api/claims/[id]/police-report">) => {
  const user = await requireRole("claimant");
  const { id } = await ctx.params;
  const { filed } = await parseBody(req, Body);
  const store = getStore();
  const claim = requireOwnerOrOfficer(user, store.getClaim(id));
  if (claim.claimantId !== user.id) throw new HttpError(403, "This is not your claim.");
  store.setPoliceReportFiled(id, filed);
  return json({ claim: store.getClaim(id) });
});
