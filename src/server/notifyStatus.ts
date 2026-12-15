/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-19
 * Human review: — — (pending)
 */
import { writeStatusUpdate } from "../ai/notify";
import { buildPins } from "../core/pins";
import type { Status } from "../core/status";
import { getStore } from "../db/store";

/**
 * Runs after the response (D-32): writes the claimant's status notification and stores it. Never throws.
 * The claimant's own moves (answering a question) are not notified. The officer's question on "info requested"
 * is stored verbatim as the quote and is never rewritten by the AI.
 */
export async function notifyStatusChange(claimId: string, to: Status, actorId: string, reason: string | null): Promise<void> {
  try {
    const store = getStore();
    const claim = store.getClaim(claimId);
    if (!claim || claim.claimantId === actorId) return;
    const user = store.getUser(claim.claimantId);
    if (!user) return;
    const pins = buildPins(claim, store.getHistory(claimId), store.clock().now());
    const update = await writeStatusUpdate(claim, to, reason, user.needs, pins);
    store.addNotification({
      userId: claim.claimantId, claimId, title: update.title, body: update.body, source: update.source,
      quote: to === "info_requested" ? reason?.trim() || null : null,
    });
  } catch (e) {
    console.error("[tenang] notification failed:", (e as Error).message);
  }
}
