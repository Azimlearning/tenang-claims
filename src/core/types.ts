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

/** Which cover a claim is under: a car (motor) or the home (property). Decided in D-30. */
export const LINES = ["vehicle", "property"] as const;
export type Line = (typeof LINES)[number];

export const INCIDENT_KINDS = [
  "hit_while_parked", "collision", "hit_and_run", "theft", "break_in", "house_fire", "flood_water", "storm_tree", "other",
] as const;
export type IncidentKind = (typeof INCIDENT_KINDS)[number];
export const INCIDENT_LABEL: Record<IncidentKind, string> = {
  hit_while_parked: "My parked car was hit",
  collision: "Collision while driving",
  hit_and_run: "Hit and run",
  theft: "Theft or break-in",
  break_in: "Break-in or theft at home",
  house_fire: "House fire",
  flood_water: "Flood or water damage",
  storm_tree: "Storm or fallen tree",
  other: "Something else",
};

const VEHICLE_KINDS = ["hit_while_parked", "collision", "hit_and_run", "theft", "other"] as const satisfies readonly IncidentKind[];
const PROPERTY_KINDS = ["break_in", "house_fire", "flood_water", "storm_tree", "other"] as const satisfies readonly IncidentKind[];

/** The incident types a claim under this line may use. "other" belongs to both lines. */
export function kindsFor(line: Line): readonly IncidentKind[] {
  return line === "property" ? PROPERTY_KINDS : VEHICLE_KINDS;
}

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
  line: Line;
  /** Vehicle plate, used for the duplicate flag on car claims. Empty for home claims. Fake values only. */
  plate: string;
  /** Property address, used for the duplicate flag on home claims. Empty for car claims. Fake values only. */
  address: string;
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
