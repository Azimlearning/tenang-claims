/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { getStore } from "@/db/store";

// Shared by the route handlers. The underscore folder keeps this out of the routing table.

/** Cookie holding the GenUI mode chosen in the header toggle (D-07). Read by /api/plan and by pages. */
export const GENUI_COOKIE = "tenang_genui_mode";

/** "Now" for every server-side rule. Uses the store clock so the demo fast-forward works. */
export function serverNow(): Date {
  return getStore().clock().now();
}
