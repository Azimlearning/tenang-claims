/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-22, AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
import { z } from "zod";
import { reviewClaim } from "@/ai/review";
import { HttpError, requireOwnerOrOfficer, requireRole } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiHandler, json } from "@/server/http";
import { limitAiCalls } from "@/server/ratelimit";

const Params = z.object({ id: z.string().min(1).max(64) });

// AI review for the officer: a checklist plus a recommendation. It reads the claim and writes nothing.
// The officer decides and presses the real button (POST .../transition); this route never changes a status.
export const POST = apiHandler(async (_req: Request, ctx: RouteContext<"/api/claims/[id]/review">) => {
  const user = await requireRole("officer");
  const parsed = Params.safeParse(await ctx.params);
  if (!parsed.success) throw new HttpError(400, "Invalid claim id.");
  const store = getStore();
  const claim = requireOwnerOrOfficer(user, store.getClaim(parsed.data.id));
  // S-15: like the draft route, only the officer handling the claim can run the review.
  if (claim.assigneeId !== user.id) throw new HttpError(403, "Only the officer handling this claim can run the AI review.");
  limitAiCalls("review", user.id);
  const review = await reviewClaim(claim, store.getHistory(claim.id), store.clock().now(), {
    actor: { id: user.id, role: user.role },
    policy: claim.policyId ? store.getPolicy(claim.policyId) : null,
  });
  return json({ review });
});
