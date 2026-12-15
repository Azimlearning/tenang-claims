/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import { after } from "next/server";
import type { Store } from "@/db/store";
import { sendPending } from "@/notify/send";
import { mailerFromEnv } from "@/notify/transport";

/**
 * Send queued emails after the response is sent (D-29), so the user never waits on the mail server.
 * sendPending never throws; the extra catch is belt and braces.
 */
export function flushOutboxAfterResponse(store: Store): void {
  after(async () => {
    try {
      await sendPending(store.db, mailerFromEnv(), () => store.clock().now());
    } catch (e) {
      console.error("[tenang] outbox flush failed:", (e as Error).message);
    }
  });
}
