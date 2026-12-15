/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import type { Status } from "../core/status";
import type { Claim } from "../core/types";
import type { Store } from "../db/store";
import { buildEmail, kindForMove, type NotifyKind, type Recipient } from "./messages";
import { enqueue } from "./outbox";

// Turn a successful event into outbox rows (D-29). Called by route handlers AFTER the store has committed,
// so the seed (which also uses changeStatus) never sends email. Never throws: a notification problem
// must not turn a successful status change into an error for the user.

export function appBaseUrl(env: Record<string, string | undefined> = process.env): string {
  return env.APP_BASE_URL?.trim() || "http://localhost:3000";
}

function recipientFor(store: Store, userId: string | null): Recipient | null {
  if (!userId) return null;
  const u = store.getUser(userId);
  if (!u || (u.role !== "claimant" && u.role !== "officer")) return null;
  return { id: u.id, name: u.name, role: u.role };
}

function queue(
  store: Store, kind: NotifyKind, claim: Claim, status: Status, recipientId: string | null, actorId: string,
  quote: string | null, now: Date,
): number | null {
  try {
    const recipient = recipientFor(store, recipientId);
    if (!recipient) return null;
    if (recipient.id === actorId) return null; // never email people about their own action
    const actorName = store.getUser(actorId)?.name ?? "Tenang";
    const email = buildEmail({ kind, claimId: claim.id, status, recipient, actorName, quote, baseUrl: appBaseUrl() });
    return enqueue(store.db, email, now);
  } catch (e) {
    console.error("[tenang] could not queue email:", (e as Error).message);
    return null;
  }
}

/** New claim: confirm receipt to the claimant ("we'll email you", and we actually do). */
export function notifyClaimReceived(store: Store, claim: Claim, now: Date): number | null {
  // The claimant is the actor here, but this confirmation is the one email they should get about their own action.
  try {
    const recipient = recipientFor(store, claim.claimantId);
    if (!recipient) return null;
    const email = buildEmail({
      kind: "received", claimId: claim.id, status: claim.status, recipient, actorName: recipient.name, quote: null, baseUrl: appBaseUrl(),
    });
    return enqueue(store.db, email, now);
  } catch (e) {
    console.error("[tenang] could not queue email:", (e as Error).message);
    return null;
  }
}

/** A status change committed by store.changeStatus. `before` is the claim as it was before the move. */
export function notifyStatusChange(store: Store, before: Pick<Claim, "status">, after: Claim, actorId: string, reason: string | null, now: Date): number | null {
  const move = kindForMove(before.status, after.status);
  if (!move) return null;
  const recipientId = move.audience === "claimant" ? after.claimantId : after.assigneeId;
  const quote = move.kind === "in_review" ? null : reason;
  return queue(store, move.kind, after, after.status, recipientId, actorId, quote, now);
}

/** A manager reassigned the claim: tell the new officer. The claimant's status did not change, so no email to them. */
export function notifyReassigned(store: Store, after: Claim, actorId: string, reason: string, now: Date): number | null {
  return queue(store, "reassigned", after, after.status, after.assigneeId, actorId, reason, now);
}
