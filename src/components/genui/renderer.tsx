/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
"use client";

import type { ComponentType } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import type { CatalogId, RenderBlock, ResolvedPlan } from "../../genui/plan";
import { screenMood } from "../../genui/explain";
import { cx } from "../ui/primitives";
import BuddyTip from "./BuddyTip";
import CallMeCard from "./CallMeCard";
import ClaimTracker from "./ClaimTracker";
import CompactForm from "./CompactForm";
import DeadlineClock from "./DeadlineClock";
import FreeCard from "./FreeCard";
import HolderBadge from "./HolderBadge";
import PhotoChecklist from "./PhotoChecklist";
import PriorityAction from "./PriorityAction";
import RouteExplainer from "./RouteExplainer";
import StepCard from "./StepCard";
import TowWarning from "./TowWarning";
import { MOOD_STYLE, stackGap, type BlockProps, type RenderContext } from "./context";

// Renders a validated plan, block by block, in order. Every component reads ONLY its slots (pins were merged in
// by mergePins). An unknown component is skipped with a console warning (docs/BRIEF.md §5 renderer.tsx).
// The whole screen sits in a mood frame (a thin coloured bar, a tint and a label). With `animate`, blocks glide to
// their new places when the plan changes (motion layout); people who ask for reduced motion get an instant swap.

// contextFor lives in ./context (pure): server pages must import it from there, not from this client module.

const CATALOG: Record<CatalogId, ComponentType<BlockProps>> = {
  StepCard, CompactForm, ClaimTracker, HolderBadge, DeadlineClock, TowWarning, BuddyTip, PhotoChecklist, RouteExplainer, CallMeCard,
  PriorityAction, FreeCard,
};

/** Stable key per block, so the SAME card keeps its identity when a new plan moves it (that is what animates). */
function blockKeys(blocks: RenderBlock[]): string[] {
  const seen = new Map<string, number>();
  return blocks.map((b) => {
    const base =
      b.component === "DeadlineClock" ? `${b.component}.${String(b.slots.which)}` : b.component === "FreeCard" ? `FreeCard.${String(b.slots.title)}` : b.component;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}.${n}`;
  });
}

type Renderable = Pick<ResolvedPlan, "plan" | "badge" | "blocked"> & Partial<Pick<ResolvedPlan, "fallbackReason" | "source">> & { sourceLabel?: string };

export default function GenuiRenderer({ resolved, ctx, animate = false }: { resolved: Renderable; ctx: RenderContext; animate?: boolean }) {
  const { plan } = resolved;
  const mood = MOOD_STYLE[screenMood(plan, ctx.moodOverride)];
  const keys = blockKeys(plan.blocks);
  return (
    <MotionConfig reducedMotion="user">
      <div
        data-density={ctx.density ?? "regular"}
        className={cx("overflow-hidden rounded-3xl border", mood.border, mood.tint, plan.textScale === "large" ? "text-scale-large" : "text-base")}
      >
        <div aria-hidden className={cx("h-1.5", mood.bar)} />
        <div className={cx("flex flex-col p-3 sm:p-4", stackGap(ctx))}>
          <AnimatePresence initial={false} mode="popLayout">
            {plan.blocks.map((block, i) => {
              const Component = CATALOG[block.component];
              if (!Component) {
                console.warn(`[genui] unknown component "${block.component}" skipped`);
                return null;
              }
              return (
                <motion.div
                  key={keys[i]}
                  layout={animate ? "position" : false}
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 260, damping: 28, delay: animate ? i * 0.06 : 0 }}
                >
                  <Component slots={block.slots} ctx={resolved.source ? { ...ctx, source: resolved.source } : ctx} />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
