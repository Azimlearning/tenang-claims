/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-19
 * Human review: — — (pending)
 */
import { requireUser } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiHandler, json } from "@/server/http";

// The signed-in user's own notifications, newest first (D-32). No id in the URL: nobody can ask for someone else's.
export const GET = apiHandler(async () => {
  const user = await requireUser();
  const store = getStore();
  const items = store.listNotifications(user.id, 20);
  return json({ items, unread: store.unreadCount(user.id) });
});
