/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { requireRole } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiHandler, json } from "@/server/http";
import { serverNow } from "@/app/api/_lib/common";
import { computeStats } from "@/app/api/_lib/stats";

export const GET = apiHandler(async () => {
  await requireRole("officer");
  const store = getStore();
  return json(computeStats(store.listClaims(), store.listUsers(), serverNow()));
});
