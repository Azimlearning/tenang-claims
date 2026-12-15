/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { z } from "zod";
import { requireOwnerOrOfficer, requireUser } from "@/auth/guard";
import { STATUSES } from "@/core/status";
import { getStore } from "@/db/store";
import { apiError, apiHandler, json, parseBody } from "@/server/http";
import { serverNow } from "@/app/api/_lib/common";

const Body = z.object({ to: z.enum(STATUSES), reason: z.string().max(1000).optional() });

// The only way a status changes over HTTP. The state machine decides (409 impossible jump, 403 wrong person,
// 400 missing reason); the store writes claim + history in one transaction.
export const POST = apiHandler(async (req: Request, ctx: RouteContext<"/api/claims/[id]/transition">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const body = await parseBody(req, Body);
  const store = getStore();
  requireOwnerOrOfficer(user, store.getClaim(id)); // 404 unknown, 403 someone else's claim
  const r = store.changeStatus(id, body.to, { id: user.id, role: user.role }, body.reason ?? null, serverNow());
  if (!r.ok) return apiError(r.code, r.message);
  return json({ claim: r.claim });
});
