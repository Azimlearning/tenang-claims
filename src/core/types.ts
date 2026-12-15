/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending)
 */
import type { Role, Status } from "./status";

// Shared domain shapes. Dates are ISO strings at rest and over the wire.

/** Stated needs, chosen by the claimant. Personas come from these, never from age (D-10). */
export interface Needs {
  bigText: boolean;
  oneStep: boolean;
  pictures: boolean;
  hurry: boolean;
}

export const DEFAULT_NEEDS: Needs = { bigText: false, oneStep: false, pictures: false, hurry: false };

export interface User {
  id: string;
  name: string;
  role: Role;
  needs: Needs;
}

export const INCIDENT_KINDS = ["hit_while_parked", "collision", "hit_and_run", "theft", "other"] as const;
export type IncidentKind = (typeof INCIDENT_KINDS)[number];
export const INCIDENT_LABEL: Record<IncidentKind, string> = {
  hit_while_parked: "My parked car was hit",
  collision: "Collision while driving",
  hit_and_run: "Hit and run",
  theft: "Theft or break-in",
  other: "Something else",
};

/** AI triage hint for officers (idea from the practice repo). Shown labelled; never changes the score. */
export interface AiHint {
  suggestedPriority: "low" | "medium" | "high";
  summary: string;
  missingInfo: string[];
  confidence: number;
  source: "openrouter" | "anthropic" | "mock" | "fallback";
  needsReview: boolean;
}

export interface Claim {
  id: string;
  claimantId: string;
  claimantName: string;
  assigneeId: string | null;
  assigneeName: string | null;
  status: Status;
  what: IncidentKind;
  incidentAt: string;
  location: string;
  description: string;
  /** Vehicle plate, used for the duplicate flag. Fake values only. */
  plate: string;
  injured: boolean;
  drivable: boolean;
  policeReportFiled: boolean;
  estimatedSen: number | null;
  keywordHits: string[];
  duplicateOf: string | null;
  aiHint: AiHint | null;
  createdAt: string;
  /** Time of the last status change (drives the "waiting" urgency). */
  updatedAt: string;
}

export interface HistoryRow {
  id: number;
  claimId: string;
  actorId: string;
  actorName: string;
  fromStatus: Status | null;
  toStatus: Status;
  reason: string | null;
  at: string;
  /** "status" (default) is a state change; "reassign" is a manager moving the claim to another officer. */
  kind?: "status" | "reassign";
}
