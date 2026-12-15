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
  const user = await requireRole("officer");
  const body = await parseBody(req, Body);
  const store = getStore();
  const before = store.clockOffsetMs();
  store.setClockOffsetMs("reset" in body ? 0 : before + body.addHours * HOUR_MS);
  // S-09: the clock is shared by everyone, so every change is recorded (who, what, when). Left on in the demo on purpose.
  store.recordAudit(user.id, "demo_clock", "reset" in body ? `reset (was ${before / HOUR_MS} h)` : `add ${body.addHours} h (was ${before / HOUR_MS} h)`);
  return json({ offsetMs: store.clockOffsetMs(), now: store.clock().now().toISOString() });
});
