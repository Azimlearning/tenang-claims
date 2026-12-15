/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-18
 * Human review: — — (pending)
 */
import { z } from "zod";
import { HttpError, requireOwnerOrOfficer, requireRole } from "@/auth/guard";
import { URGENT_REASONS } from "@/core/types";
import { getStore } from "@/db/store";
import { forClaimant } from "@/server/claimView";
import { apiHandler, json, parseBody } from "@/server/http";

const Body = z.object({ reason: z.enum(URGENT_REASONS), note: z.string().trim().max(200).optional() });

// The claimant marks their own open claim "super urgent" (D-31). It raises the score; an officer still decides.
export const POST = apiHandler(async (req: Request, ctx: RouteContext<"/api/claims/[id]/urgent">) => {
  const user = await requireRole("claimant");
  const { id } = await ctx.params;
  const body = await parseBody(req, Body);
  const store = getStore();
  requireOwnerOrOfficer(user, store.getClaim(id));
  const r = store.markUrgent(id, body.reason, body.note || null, user);
  if (!r.ok) throw new HttpError(r.code, r.message);
  return json({ claim: forClaimant(r.claim) });
});
