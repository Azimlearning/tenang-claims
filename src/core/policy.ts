/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { formatSen } from "./money";
import type { IncidentKind, Line } from "./types";

// Dummy policies (D-31). Every price and sum here is invented for the demo; nothing is real insurance.
// Pure: the server recomputes each total from the chosen cover ids, so the browser never sets a price.

export interface CoverOption {
  id: string;
  label: string;
  /** Added to the insured amount, in RM. */
  sumRm: number;
  /** Added to the monthly payment, in RM. */
  monthlyRm: number;
  /** Incident types this cover pays for. Empty means the cover adds to the sum but pays no claim of its own. */
  covers: IncidentKind[];
}

export interface Product {
  line: Line;
  title: string;
  base: { label: string; sumRm: number; monthlyRm: number };
  options: CoverOption[];
}

export const PRODUCTS: Record<Line, Product> = {
  vehicle: {
    line: "vehicle",
    title: "Car cover",
    base: { label: "Third-party liability (always included)", sumRm: 100000, monthlyRm: 120 },
    options: [
      { id: "collision", label: "Collision and accident damage", sumRm: 50000, monthlyRm: 90, covers: ["hit_while_parked", "collision", "hit_and_run"] },
      { id: "theft", label: "Theft and break-in", sumRm: 30000, monthlyRm: 50, covers: ["theft"] },
      { id: "windscreen", label: "Windscreen", sumRm: 20000, monthlyRm: 40, covers: [] },
    ],
  },
  property: {
    line: "property",
    title: "Home cover",
    base: { label: "Building structure (always included)", sumRm: 500000, monthlyRm: 150 },
    options: [
      { id: "break_in", label: "Break-in and theft", sumRm: 100000, monthlyRm: 60, covers: ["break_in"] },
      { id: "fire", label: "Fire", sumRm: 300000, monthlyRm: 80, covers: ["house_fire"] },
      { id: "water", label: "Flood and water damage", sumRm: 150000, monthlyRm: 70, covers: ["flood_water"] },
      { id: "storm", label: "Storm and fallen tree", sumRm: 100000, monthlyRm: 50, covers: ["storm_tree"] },
    ],
  },
};

export interface Policy {
  id: string;
  claimantId: string;
  line: Line;
  coverIds: string[];
  sumInsuredSen: number;
  monthlySen: number;
  status: "active";
  startsAt: string;
  createdAt: string;
}

export interface Quote {
  sumRm: number;
  monthlyRm: number;
  sumInsuredSen: number;
  monthlySen: number;
}

/** Total for a product and a set of cover ids. Null if any id is unknown. Duplicate ids count once. */
export function quote(line: Line, coverIds: string[]): Quote | null {
  const product = PRODUCTS[line];
  const unique = [...new Set(coverIds)];
  const chosen: CoverOption[] = [];
  for (const id of unique) {
    const option = product.options.find((o) => o.id === id);
    if (!option) return null;
    chosen.push(option);
  }
  const sumRm = product.base.sumRm + chosen.reduce((a, o) => a + o.sumRm, 0);
  const monthlyRm = product.base.monthlyRm + chosen.reduce((a, o) => a + o.monthlyRm, 0);
  return { sumRm, monthlyRm, sumInsuredSen: sumRm * 100, monthlySen: monthlyRm * 100 };
}

export type ClaimCheck = { ok: true } | { ok: false; message: string };

/**
 * May this claimant report this incident now? Refused if they have no active policy for the line, if no policy
 * covers the incident, or if the repair estimate is more than the insured amount of the covering policy (D-31).
 */
export function checkClaimAgainstPolicies(policies: Policy[], line: Line, kind: IncidentKind, estimateSen: number | null): ClaimCheck {
  const mine = policies.filter((p) => p.line === line && p.status === "active");
  if (mine.length === 0) {
    return { ok: false, message: `You need an active ${line === "vehicle" ? "car" : "home"} policy before you can report this. Buy one from the policy page.` };
  }
  const option = PRODUCTS[line].options.find((o) => o.covers.includes(kind));
  const covering = option ? mine.filter((p) => p.coverIds.includes(option.id)) : mine;
  if (covering.length === 0) {
    return { ok: false, message: `Your policy does not include ${option!.label.toLowerCase()}, so this cannot be claimed under it.` };
  }
  const limit = Math.max(...covering.map((p) => p.sumInsuredSen));
  if (estimateSen !== null && estimateSen > limit) {
    return { ok: false, message: `The repair estimate is more than your insured amount of ${formatSen(limit)}.` };
  }
  return { ok: true };
}

export function coverLabels(line: Line, coverIds: string[]): string[] {
  return PRODUCTS[line].options.filter((o) => coverIds.includes(o.id)).map((o) => o.label);
}
