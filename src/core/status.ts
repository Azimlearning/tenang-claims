/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending: check the table against docs/BRIEF.md §5)
 */

// The claim state machine. This transition table is the single source of truth (D-04).
// Every pair NOT in TRANSITIONS is refused with HTTP 409.

export const STATUSES = ["submitted", "in_review", "info_requested", "approved", "rejected"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  submitted: "Submitted",
  in_review: "In Review",
  info_requested: "Info Requested",
  approved: "Approved",
  rejected: "Rejected",
};

export const TERMINAL: readonly Status[] = ["approved", "rejected"];

// A manager oversees officers: reads every claim and reassigns, but never decides one (D-24, ASSUMED).
export type Role = "claimant" | "officer" | "manager";

/** Who may make a move: any officer, the claim's assignee, or the claimant who owns the claim. */
export type Mover = "any_officer" | "assignee" | "owner";

export interface Transition {
  from: Status;
  to: Status;
  who: Mover;
  reasonRequired: boolean;
  /** What the reason means for this move (shown as the field label). */
  reasonLabel?: string;
}

export const TRANSITIONS: readonly Transition[] = [
  { from: "submitted", to: "in_review", who: "any_officer", reasonRequired: false },
  { from: "in_review", to: "info_requested", who: "assignee", reasonRequired: true, reasonLabel: "Question to the claimant" },
  { from: "info_requested", to: "in_review", who: "owner", reasonRequired: true, reasonLabel: "Your answer" },
  { from: "in_review", to: "approved", who: "assignee", reasonRequired: true, reasonLabel: "Reason for approval" },
  { from: "in_review", to: "rejected", who: "assignee", reasonRequired: true, reasonLabel: "Reason for rejection" },
];

export function findTransition(from: Status, to: Status): Transition | undefined {
  return TRANSITIONS.find((t) => t.from === from && t.to === to);
}

export interface Actor {
  id: string;
  role: Role;
}

export interface ClaimRef {
  status: Status;
  claimantId: string;
  assigneeId: string | null;
}

export type CheckResult =
  | { ok: true; transition: Transition }
  | { ok: false; code: 400 | 403 | 409; message: string };

/**
 * Decide whether `actor` may move `claim` to `to`.
 * Order matters: an impossible jump is a 409 whoever asks; then who-may-move (403); then the reason (400).
 */
export function checkTransition(claim: ClaimRef, to: Status, actor: Actor, reason: string | null | undefined): CheckResult {
  const t = findTransition(claim.status, to);
  if (!t) {
    return {
      ok: false,
      code: 409,
      message: `A claim cannot move from ${STATUS_LABEL[claim.status]} to ${STATUS_LABEL[to]}.`,
    };
  }
  if (actor.role === "manager") {
    return { ok: false, code: 403, message: "Managers can reassign claims but cannot approve, reject or request info. Only the assigned officer decides." };
  }
  const allowed =
    (t.who === "any_officer" && actor.role === "officer") ||
    (t.who === "assignee" && actor.role === "officer" && claim.assigneeId === actor.id) ||
    (t.who === "owner" && actor.role === "claimant" && claim.claimantId === actor.id);
  if (!allowed) {
    const whoText = { any_officer: "a claims officer", assignee: "the officer handling this claim", owner: "the claimant" }[t.who];
    return { ok: false, code: 403, message: `Only ${whoText} can do this.` };
  }
  if (t.reasonRequired && !(reason ?? "").trim()) {
    return { ok: false, code: 400, message: `${t.reasonLabel ?? "A reason"} is required.` };
  }
  return { ok: true, transition: t };
}

/** Moves the given actor could make right now (used to show buttons). */
export function availableMoves(claim: ClaimRef, actor: Actor): Transition[] {
  return TRANSITIONS.filter((t) => t.from === claim.status).filter(
    (t) => checkTransition(claim, t.to, actor, "x").ok,
  );
}
