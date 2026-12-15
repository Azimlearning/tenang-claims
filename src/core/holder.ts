/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending)
 */
import type { Status } from "./status";

// "Waiting on whom" (docs/BRIEF.md §5 holder table).

export type HolderKind = "officer" | "you" | "nobody";

export interface Holder {
  kind: HolderKind;
  /** Claimant-facing label, e.g. "Waiting on: Officer Mei Ling". */
  label: string;
}

export function holderFor(status: Status, assigneeName: string | null): Holder {
  switch (status) {
    case "submitted":
      return { kind: "officer", label: "Waiting on: a claims officer (not assigned yet)" };
    case "in_review":
      return { kind: "officer", label: `Waiting on: ${assigneeName ?? "a claims officer"}` };
    case "info_requested":
      return { kind: "you", label: "Waiting on: You" };
    case "approved":
    case "rejected":
      return { kind: "nobody", label: "Waiting on: nobody — this claim is closed" };
  }
}

/** True while the ball is with the insurer (used by the urgency clock). */
export function waitingOnOfficer(status: Status): boolean {
  return status === "submitted" || status === "in_review";
}
