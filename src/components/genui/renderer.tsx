/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import type { ComponentType } from "react";
import { ShieldBan, Sparkles } from "lucide-react";
import type { CatalogId, ResolvedPlan } from "../../genui/plan";
import type { Needs } from "../../core/types";
import { Badge, cx } from "../ui/primitives";
import BuddyTip from "./BuddyTip";
import CallMeCard from "./CallMeCard";
import ClaimTracker from "./ClaimTracker";
import CompactForm from "./CompactForm";
import DeadlineClock from "./DeadlineClock";
import HolderBadge from "./HolderBadge";
import PhotoChecklist from "./PhotoChecklist";
import RouteExplainer from "./RouteExplainer";
import StepCard from "./StepCard";
import TowWarning from "./TowWarning";
import type { BlockProps, RenderContext } from "./context";

// Renders a validated plan, block by block, in order. Every component reads ONLY its slots (pins were merged in
// by mergePins). An unknown component is skipped with a console warning (docs/BRIEF.md §5 renderer.tsx).

const CATALOG: Record<CatalogId, ComponentType<BlockProps>> = {
  StepCard, CompactForm, ClaimTracker, HolderBadge, DeadlineClock, TowWarning, BuddyTip, PhotoChecklist, RouteExplainer, CallMeCard,
};

/** Nyu's size follows the stated need: one-step → large, hurry → small corner avatar. */
export function contextFor(needs: Needs, moodOverride?: RenderContext["moodOverride"]): RenderContext {
  return { buddy: needs.oneStep ? "large" : needs.hurry ? "corner" : "medium", moodOverride };
}

export default function GenuiRenderer({ resolved, ctx }: { resolved: Pick<ResolvedPlan, "plan" | "badge" | "blocked">; ctx: RenderContext }) {
  const { plan, badge, blocked } = resolved;
  return (
    <div className={cx("space-y-5", plan.textScale === "large" && "text-scale-large")}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="sea"><Sparkles aria-hidden size={12} /> {badge}</Badge>
        {blocked.length > 0 && (
          <Badge tone="danger" className="text-sm">
            <ShieldBan aria-hidden size={14} />
            Blocked by guard: model tried to add {blocked.map((b) => `'${b}'`).join(", ")}
          </Badge>
        )}
      </div>
      {plan.blocks.map((block, i) => {
        const Component = CATALOG[block.component];
        if (!Component) {
          console.warn(`[genui] unknown component "${block.component}" skipped`);
          return null;
        }
        return <Component key={`${block.component}-${i}`} slots={block.slots} ctx={ctx} />;
      })}
    </div>
  );
}
