/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { requireOwnerOrOfficer, requireUser } from "@/auth/guard";
import { buildPins } from "@/core/pins";
import { getStore } from "@/db/store";
import { apiHandler, json } from "@/server/http";
import { serverNow } from "@/app/api/_lib/common";

export const GET = apiHandler(async (_req: Request, ctx: RouteContext<"/api/claims/[id]">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const store = getStore();
  const claim = requireOwnerOrOfficer(user, store.getClaim(id));
  const history = store.getHistory(id);
  return json({ claim, history, pins: buildPins(claim, history, serverNow()) });
});
