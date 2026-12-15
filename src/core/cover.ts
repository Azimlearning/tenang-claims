/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-25
 * Human review: — — (pending: dummy prices are fictional demo data, ASSUMED A-13)
 */
import { type AddOn, type IncidentKind, type Line, type PlanId } from "./types";

// Dummy cover choices for buying a policy (D-39). Every price and sum here is invented for the demo; nothing is real insurance.
// Pure: the server recomputes each total from the chosen cover ids, so the browser never sets a price.

export interface CoverOption {
  id: string;
  label: string;
  /** Added to the insured amount, in RM. */
  sumRm: number;
  /** Added to the monthly payment, in RM. */
  monthlyRm: number;
  /** Incident types this cover pays for (for the demo's own reading). */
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

export interface Quote {
  sumRm: number;
  monthlyRm: number;
  sumInsuredSen: number;
  monthlySen: number;
}

/** Total for a product and a set of cover ids. Null if any id is unknown. Duplicate ids count once. */
export function quote(line: Line, coverIds: string[]): Quote | null {
  const product = PRODUCTS[line];
  let sumRm = product.base.sumRm;
  let monthlyRm = product.base.monthlyRm;
  for (const id of new Set(coverIds)) {
    const option = product.options.find((o) => o.id === id);
    if (!option) return null;
    sumRm += option.sumRm;
    monthlyRm += option.monthlyRm;
  }
  return { sumRm, monthlyRm, sumInsuredSen: sumRm * 100, monthlySen: monthlyRm * 100 };
}

/** Labels of the chosen covers, in the product's order. */
export function coverLabels(line: Line, coverIds: string[]): string[] {
  return PRODUCTS[line].options.filter((o) => coverIds.includes(o.id)).map((o) => o.label);
}

/**
 * Which of the fictional plans (D-38) a dummy purchase maps to, and its add-ons. The broadest cover you chose decides the plan.
 * Windscreen alone maps to third-party: the demo plans have no windscreen cover.
 */
export function planFor(line: Line, coverIds: string[]): { plan: PlanId; addOns: AddOn[] } {
  const has = (id: string) => coverIds.includes(id);
  if (line === "vehicle") {
    const plan: PlanId = has("collision") ? "comprehensive" : has("theft") ? "third_party_fire_theft" : "third_party";
    return { plan, addOns: [] };
  }
  const plan: PlanId = has("break_in") ? "householder" : "houseowner";
  return { plan, addOns: has("water") ? ["flood"] : [] };
}
