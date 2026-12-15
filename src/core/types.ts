/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03, AI_JOURNAL.md#J-17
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
  /**
   * Simpler wording: short sentences, terms explained (J-17). Optional so needs saved before it existed
   * (and the seed) still read as "off". Not a persona of its own: a modifier for wording and helper text.
   */
  plainWords?: boolean;
}

export const DEFAULT_NEEDS: Needs = { bigText: false, oneStep: false, pictures: false, hurry: false, plainWords: false };

/** Every stated need, in display order. */
export const NEED_KEYS = ["bigText", "oneStep", "pictures", "hurry", "plainWords"] as const satisfies readonly (keyof Needs)[];

/** Fill in any need missing from stored or old data as "off". Unknown keys are dropped. */
export function normalizeNeeds(raw: Partial<Record<keyof Needs, unknown>> | null | undefined): Needs {
  const out = { ...DEFAULT_NEEDS };
  for (const k of NEED_KEYS) out[k] = raw?.[k] === true;
  return out;
}

export const sameNeeds = (a: Needs, b: Needs): boolean => NEED_KEYS.every((k) => Boolean(a[k]) === Boolean(b[k]));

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

/** Why a claimant marks a claim super urgent (D-31). A fixed list, so it can be scored and shown safely. */
export const URGENT_REASONS = ["someone_hurt", "stranded", "blocking_road", "other"] as const;
export type UrgentReason = (typeof URGENT_REASONS)[number];
export const URGENT_REASON_LABEL: Record<UrgentReason, string> = {
  someone_hurt: "Someone is hurt",
  stranded: "I am stranded and need help",
  blocking_road: "My car is blocking the road",
  other: "Something else is urgent",
};

/** The plans a policy can be (P6, D-38). Fictional demo plans: what each one lists is in `src/core/policy.ts` (A-13). */
export const PLANS = ["comprehensive", "third_party_fire_theft", "third_party", "houseowner", "householder"] as const;
export type PlanId = (typeof PLANS)[number];
export const PLAN_LINE: Record<PlanId, Line> = {
  comprehensive: "vehicle", third_party_fire_theft: "vehicle", third_party: "vehicle", houseowner: "property", householder: "property",
};
/** Optional extras on a policy. Only flood cover exists in this demo. */
export const ADD_ONS = ["flood"] as const;
export type AddOn = (typeof ADD_ONS)[number];

/**
 * A claimant's own (fictional) insurance policy. Every claim is filed under one (D-38).
 * Dates are Malaysia calendar days, "YYYY-MM-DD", both ends included. Money is integer sen.
 */
export interface Policy {
  id: string;
  holderId: string;
  /** Fictional policy number. */
  policyNo: string;
  line: Line;
  plan: PlanId;
  /** The insured car's plate (car policies). Empty for home policies. */
  plate: string;
  /** The insured property's address (home policies). Empty for car policies. */
  address: string;
  startsAt: string;
  endsAt: string;
  sumInsuredSen: number;
  excessSen: number;
  addOns: AddOn[];
  /** Dummy policies (D-39): the covers chosen at buy time, and the dummy monthly payment in sen. Seeded policies have none. */
  coverIds?: string[];
  monthlySen?: number;
  /** ISO instant the policy was bought (D-40). Cover never reaches back before it. Seeded policies have none: no restriction. */
  purchasedAt?: string | null;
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
  /** The policy this claim was filed under (D-38). Null for claims made before policies existed and not matched. */
  policyId: string | null;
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
  /** The claimant marked this claim super urgent (D-31). Raises the score; never decides anything. */
  claimantUrgent: boolean;
  urgentReason: UrgentReason | null;
  /** Claimant's own words. Untrusted text: shown as plain text, never sent to a model outside a data block. */
  urgentNote: string | null;
  urgentAt: string | null;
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
  /** "status" (default) is a state change; "reassign" is a manager moving the claim to another officer; "note" is a staff-only record of another change (D-40). */
  kind?: "status" | "reassign" | "note";
}
