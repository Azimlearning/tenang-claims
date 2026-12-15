/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-12
 * Human review: — — (pending)
 */
import { z } from "zod";
import { requireRole } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiError, apiHandler, json, parseBody } from "@/server/http";
import { flushOutboxAfterResponse } from "@/app/api/_lib/notify";
import { notifyReassigned } from "@/notify/events";

const Body = z.object({
  claimId: z.string().trim().min(1).max(32),
  toOfficerId: z.string().trim().min(1).max(64),
  reason: z.string().trim().min(1, "A reason is required.").max(500),
});

// A manager moves an open claim to another officer. The store checks the rules and writes the claim row
// and the history row in one transaction (403 / 400 / 404 / 409 come from there). Time is the store clock.
export const POST = apiHandler(async (req: Request) => {
  const user = await requireRole("manager");
  const body = await parseBody(req, Body);
  const store = getStore();
  const r = store.reassign(body.claimId, body.toOfficerId, body.reason, { id: user.id, role: user.role });
  if (!r.ok) return apiError(r.code, r.message);
  // Tell the new officer (D-29). Sent after the response; never throws.
  notifyReassigned(store, r.claim, user.id, body.reason, store.clock().now());
  flushOutboxAfterResponse(store);
  return json({ claim: r.claim });
});
