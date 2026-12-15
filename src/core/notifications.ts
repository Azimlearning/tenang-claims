/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-19
 * Human review: — — (pending)
 */

// Shape of a status notification (D-32). Pure types only: the store and the UI both import this.

export const NOTIFICATION_SOURCES = ["openrouter", "anthropic", "template"] as const;
export type NotificationSource = (typeof NOTIFICATION_SOURCES)[number];

export interface Notification {
  id: number;
  userId: string;
  claimId: string;
  kind: "status";
  /** Pinned: built in code from the claim id and the status label. */
  title: string;
  /** Written by the AI for the claimant's needs, or the standard template. Never carries facts of its own. */
  body: string;
  /** The officer's own words (a question), shown verbatim in a separate quoted block. Never rewritten. */
  quote: string | null;
  source: NotificationSource;
  createdAt: string;
  readAt: string | null;
}
