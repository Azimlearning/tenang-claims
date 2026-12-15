/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { type RenderPlan, type ReportPins } from "../../genui/plan";
import type { Needs } from "../../core/types";

// The report form must always exist, whatever plan came back (the model must never be able to remove it).
// Rule: one-step pace → a StepCard wizard; otherwise a CompactForm. Fix the plan up if it disagrees.
// Pure (no "use client") so the server page can call it.
export function ensureFormBlock(plan: RenderPlan, pins: ReportPins, needs: Needs): RenderPlan {
  const want = plan.pace === "one-step" ? "StepCard" : "CompactForm";
  const isForm = (c: string) => c === "StepCard" || c === "CompactForm";
  const existing = plan.blocks.find((b) => b.component === want);
  const pinned = { requiredFields: pins.requiredFields, legal: pins.legal };
  const form = existing ?? {
    component: want,
    slots:
      want === "StepCard"
        ? { helperTone: "gentle", picture: needs.pictures, explainDepth: "short", ...pinned }
        : { grouping: "single", fieldOrder: [...pins.applicableFields], ...pinned },
  };
  const firstFormAt = plan.blocks.findIndex((b) => isForm(b.component));
  const rest = plan.blocks.filter((b) => !isForm(b.component));
  const at = firstFormAt < 0 ? rest.length : Math.min(firstFormAt, rest.length);
  return { ...plan, blocks: [...rest.slice(0, at), form, ...rest.slice(at)] };
}
