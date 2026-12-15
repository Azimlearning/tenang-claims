/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { z } from "zod";
import { requireRole } from "@/auth/guard";
import { HOUR_MS } from "@/core/clock";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";

// Demo fast-forward: shifts the server clock so "waiting" time and deadlines can be shown in seconds.
const Body = z.union([
  z.strictObject({ addHours: z.number().positive().max(24 * 90) }),
  z.strictObject({ reset: z.literal(true) }),
]);

export const POST = apiHandler(async (req: Request) => {
  await requireRole("officer");
  const body = await parseBody(req, Body);
  const store = getStore();
  store.setClockOffsetMs("reset" in body ? 0 : store.clockOffsetMs() + body.addHours * HOUR_MS);
  return json({ offsetMs: store.clockOffsetMs(), now: store.clock().now().toISOString() });
});
