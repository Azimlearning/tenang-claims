/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-24
 * Human review: — — (pending: the coverage table is fictional demo data, ASSUMED A-13)
 */
import { TEXT, type TextKey } from "../i18n/en";
import { formatSen } from "./money";
import { PLAN_LINE, kindsFor, type Claim, type IncidentKind, type PlanId, type Policy } from "./types";

// Claims are checked against the claimant's own policy (D-38). Pure: no React, no AI, no I/O, and time is passed in.
// The AI never states cover, limits, excess or payout. Errors refuse a claim that cannot be right; flags only warn,
// and an officer decides. Every sentence is pinned in src/i18n/en.ts; amounts are formatted here from sen.
// ASSUMED (A-13): the plans, the table below, the limits and the seed policies are fictional demo data.

/**
 * What each fictional plan lists. "notCovered" incident types raise a soft flag; a type in neither list is flagged too.
 * `needsAddOn` lists the types that are covered only when the policy has that add-on.
 */
export const PLAN_COVERAGE: Record<PlanId, { covered: readonly IncidentKind[]; notCovered: readonly IncidentKind[]; needsAddOn?: Partial<Record<IncidentKind, "flood">> }> = {
  comprehensive: { covered: ["hit_while_parked", "collision", "hit_and_run", "theft", "other"], notCovered: [] },
  third_party_fire_theft: { covered: ["theft", "other"], notCovered: ["hit_while_parked", "collision", "hit_and_run"] },
  third_party: { covered: ["other"], notCovered: ["hit_while_parked", "collision", "hit_and_run", "theft"] },
  houseowner: { covered: ["house_fire", "storm_tree", "other", "flood_water"], notCovered: ["break_in"], needsAddOn: { flood_water: "flood" } },
  householder: { covered: ["break_in", "house_fire", "other", "flood_water"], notCovered: ["storm_tree"], needsAddOn: { flood_water: "flood" } },
};

/** The policy ends within this many days of the report: shown as information only. */
export const EXPIRING_SOON_DAYS = 30;

export type PolicyFlagCode = "not_in_plan" | "needs_add_on" | "over_sum_insured" | "expiring_soon";
export interface PolicyFlag {
  code: PolicyFlagCode;
  /** "warn" flags mean "may not be covered, an officer decides". "info" flags are only a heads-up. */
  severity: "warn" | "info";
  text: string;
}
export interface PolicyError {
  /** The form field the message belongs to. */
  field: "incidentAt" | "what" | "policyId";
  message: string;
}
export interface PolicyCheckInput {
  what: IncidentKind;
  /** ISO instant. */
  incidentAt: string;
  estimatedSen: number | null;
}
export interface PolicyCheck {
  errors: PolicyError[];
  flags: PolicyFlag[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MYT_MS = 8 * 60 * 60 * 1000;

/** The Malaysia calendar day of an instant, "YYYY-MM-DD". */
export const malaysiaDay = (d: Date): string => new Date(d.getTime() + MYT_MS).toISOString().slice(0, 10);

const dayFmt = new Intl.DateTimeFormat("en-MY", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
/** "YYYY-MM-DD" → "15 Dec 2026". */
export const fmtPolicyDay = (day: string): string => dayFmt.format(new Date(`${day}T00:00:00Z`));

const fill = (key: TextKey, vars: Record<string, string>): string =>
  TEXT[key].replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);

/** "active" runs from startsAt to endsAt, both days included. */
export function policyStatus(policy: Pick<Policy, "startsAt" | "endsAt">, now: Date): "active" | "ended" | "upcoming" {
  const today = malaysiaDay(now);
  if (today > policy.endsAt) return "ended";
  if (today < policy.startsAt) return "upcoming";
  return "active";
}

/** True when any flag says "may not be covered". Used by the AI review cap. */
export const hasCoverFlag = (flags: readonly PolicyFlag[]): boolean => flags.some((f) => f.severity === "warn");

export function checkClaimAgainstPolicy(policy: Policy, input: PolicyCheckInput, now: Date): PolicyCheck {
  const errors: PolicyError[] = [];
  const flags: PolicyFlag[] = [];

  // Errors: the claim cannot be right.
  if (!(kindsFor(policy.line) as readonly string[]).includes(input.what)) {
    errors.push({ field: "what", message: TEXT["policy.err.kind"] });
  }
  const incident = new Date(input.incidentAt);
  if (Number.isNaN(incident.getTime())) {
    errors.push({ field: "incidentAt", message: TEXT["policy.err.date"] });
  } else if (incident.getTime() > now.getTime()) {
    errors.push({ field: "incidentAt", message: TEXT["policy.err.future"] });
  } else if (policy.purchasedAt && !(incident.getTime() >= Date.parse(policy.purchasedAt))) {
    // D-40 (S-01): cover never reaches back before the moment the policy was bought, so "buy after the crash" fails.
    // The comparison is on the instant. An input with no time of day ("2026-12-15") parses as midnight UTC, which is
    // earlier than any purchase made that day, so a same-day date-only incident is refused: it cannot be shown to be
    // after the purchase. An unreadable purchasedAt also refuses (the safe side). The API only accepts full instants.
    errors.push({ field: "incidentAt", message: fill("policy.err.beforePurchase", { no: policy.policyNo }) });
  } else {
    const day = malaysiaDay(incident);
    if (day < policy.startsAt || day > policy.endsAt) {
      errors.push({
        field: "incidentAt",
        message: fill("policy.err.period", { no: policy.policyNo, start: fmtPolicyDay(policy.startsAt), end: fmtPolicyDay(policy.endsAt) }),
      });
    }
  }

  // Flags: the claim may go through, but it may not be covered.
  const cover = PLAN_COVERAGE[policy.plan];
  if (PLAN_LINE[policy.plan] === policy.line && (kindsFor(policy.line) as readonly string[]).includes(input.what)) {
    const addOn = cover.needsAddOn?.[input.what];
    if (addOn && cover.covered.includes(input.what)) {
      if (!policy.addOns.includes(addOn)) flags.push({ code: "needs_add_on", severity: "warn", text: TEXT["policy.flag.needs_add_on"] });
    } else if (!cover.covered.includes(input.what)) {
      flags.push({ code: "not_in_plan", severity: "warn", text: TEXT["policy.flag.not_in_plan"] });
    }
  }
  if (input.estimatedSen != null && input.estimatedSen > policy.sumInsuredSen) {
    flags.push({ code: "over_sum_insured", severity: "warn", text: fill("policy.flag.over_sum_insured", { sum: formatSen(policy.sumInsuredSen) }) });
  }
  const daysLeft = Math.round((Date.parse(`${policy.endsAt}T00:00:00Z`) - Date.parse(`${malaysiaDay(now)}T00:00:00Z`)) / DAY_MS);
  if (daysLeft >= 0 && daysLeft <= EXPIRING_SOON_DAYS) {
    flags.push({ code: "expiring_soon", severity: "info", text: fill("policy.flag.expiring_soon", { date: fmtPolicyDay(policy.endsAt) }) });
  }
  return { errors, flags };
}

/** The same check for a claim that already exists. "Now" is the day it was reported, so the result does not drift. */
export function checkStoredClaim(policy: Policy, claim: Pick<Claim, "what" | "incidentAt" | "estimatedSen" | "createdAt">): PolicyCheck {
  return checkClaimAgainstPolicy(policy, { what: claim.what, incidentAt: claim.incidentAt, estimatedSen: claim.estimatedSen }, new Date(claim.createdAt));
}

/** One line for cards: "Comprehensive car plan". */
export const planLabel = (plan: PlanId): string => TEXT[`plan.${plan}` as TextKey];

/** What the policy insures: the plate or the address. */
export const insuredLabel = (policy: Pick<Policy, "line" | "plate" | "address">): string => (policy.line === "property" ? policy.address : policy.plate);
