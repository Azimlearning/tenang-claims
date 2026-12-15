/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-19
 * Human review: — — (pending)
 */
import { z } from "zod";
import { requireUser } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";

const Body = z
  .object({ ids: z.array(z.number().int().positive()).max(100).optional(), all: z.literal(true).optional() })
  .refine((b) => b.all === true || (b.ids?.length ?? 0) > 0, { message: "Give ids or all." });

// Mark the signed-in user's own notifications as read. Ids that are not theirs are ignored.
export const POST = apiHandler(async (req: Request) => {
  const user = await requireUser();
  const body = await parseBody(req, Body);
  const store = getStore();
  store.markRead(user.id, body.all ? "all" : body.ids!);
  return json({ unread: store.unreadCount(user.id) });
});
