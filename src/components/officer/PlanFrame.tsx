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
// The guard report sits beside the frame on the compare page.
export function PlanFrame({ plan, needs, moodOverride }: { plan: ResolvedPlan & { sourceLabel?: string }; needs: Needs; moodOverride?: Mood }) {
  return <GenuiRenderer resolved={plan} ctx={contextFor(needs, moodOverride)} />;
}
