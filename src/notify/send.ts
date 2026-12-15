/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import type { DatabaseSync } from "node:sqlite";
import { claimForSending, listSendable, markResult } from "./outbox";
import type { Mailer } from "./transport";

export interface SendSummary {
  sent: number;
  logged: number;
  failed: number;
}

/**
 * Send what is waiting in the outbox. Never throws: a mail outage is recorded on the row
 * (status "failed", error text) and retried on the next flush, up to MAX_ATTEMPTS.
 */
export async function sendPending(db: DatabaseSync, mailer: Mailer, now: () => Date): Promise<SendSummary> {
  const out: SendSummary = { sent: 0, logged: 0, failed: 0 };
  let rows;
  try {
    rows = listSendable(db);
  } catch (e) {
    console.error("[tenang] outbox read failed:", (e as Error).message);
    return out;
  }
  for (const row of rows) {
    try {
      if (!claimForSending(db, row.id)) continue;
    } catch (e) {
      console.error("[tenang] outbox lock failed:", (e as Error).message);
      continue;
    }
    try {
      await mailer.send(row);
      const status = mailer.kind === "console" ? "logged" : "sent";
      markResult(db, row.id, status, null, now());
      out[status]++;
    } catch (e) {
      const msg = (e as Error).message || "send failed";
      console.error(`[tenang] email ${row.id} failed:`, msg);
      try {
        markResult(db, row.id, "failed", msg, now());
      } catch {
        // ignore: nothing more we can do, and we must not throw
      }
      out.failed++;
    }
  }
  return out;
}
