/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import GenuiRenderer from "../genui/renderer";
import { contextFor } from "../genui/context";
import type { Needs } from "../../core/types";
import type { Mood, ResolvedPlan } from "../../genui/plan";

// The single place where the compare page touches the claimant-side renderer (LANE C).
// The renderer itself shows the mood frame, the source badge and the red "Blocked by guard" chip.
export function PlanFrame({ plan, needs, moodOverride }: { plan: ResolvedPlan & { sourceLabel?: string }; needs: Needs; moodOverride?: Mood }) {
  return <GenuiRenderer resolved={plan} ctx={contextFor(needs, moodOverride)} />;
}
