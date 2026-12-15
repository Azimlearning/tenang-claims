/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import GenuiRenderer, { contextFor } from "../genui/renderer";
import type { Needs } from "../../core/types";
import type { ResolvedPlan } from "../../genui/plan";

// The single place where the compare page touches the claimant-side renderer (LANE C).
// The renderer itself shows the plan badge and the red "Blocked by guard" chip.
export function PlanFrame({ plan, needs }: { plan: ResolvedPlan; needs: Needs }) {
  return <GenuiRenderer resolved={plan} ctx={contextFor(needs)} />;
}
