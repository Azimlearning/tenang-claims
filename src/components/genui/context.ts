/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import type { Mood, PlanSource } from "../../genui/plan";
import type { Needs } from "../../core/types";

// What every catalog component gets besides its slots. Slots decide the content; context decides how the
// person's stated needs shape every card (size of Nyu, density, big text). Pure: safe on server and client.
export interface RenderContext {
  /** Nyu: large and chatty (one-step users), small corner avatar (hurry users), or medium. */
  buddy: "large" | "medium" | "corner";
  /** Page-level mood (e.g. celebrate when approved) that wins over the plan's own mood. */
  moodOverride?: Mood;
  /** Card density from the stated needs: roomy (one step), dense (hurry), regular. */
  density?: "roomy" | "regular" | "dense";
  /** Big text was asked for. */
  large?: boolean;
  /** Plain words were asked for: helper text picks its plain variant (short sentences, terms explained). */
  plain?: boolean;
  /** Where the plan came from (set by the renderer): FreeCards say whether the AI wrote them. */
  source?: PlanSource;
}

export interface BlockProps {
  slots: Record<string, unknown>;
  ctx: RenderContext;
}

/** Nyu's size and the card density follow the stated needs: one-step → large and roomy, hurry → corner and dense. */
export function contextFor(needs: Needs, moodOverride?: Mood): RenderContext {
  return {
    buddy: needs.oneStep ? "large" : needs.hurry ? "corner" : "medium",
    moodOverride,
    density: needs.oneStep ? "roomy" : needs.hurry ? "dense" : "regular",
    large: needs.bigText,
    plain: needs.plainWords === true,
  };
}

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

/**
 * The card frame for a catalog block. Roomy cards are big and soft; dense cards are tight like a dashboard.
 * `tone` swaps the background and border colour (e.g. overdue = coral) without two bg-* classes fighting.
 */
export function shell(ctx: RenderContext, extra?: string, tone?: { bg?: string; border?: string }): string {
  const d = ctx.density ?? "regular";
  return cx(
    tone?.bg ?? "bg-card",
    tone?.border ?? "border-line",
    d === "roomy" && "space-y-4 rounded-3xl border-2 p-6 shadow-md sm:p-8",
    d === "regular" && "space-y-3 rounded-2xl border p-5 shadow-sm",
    d === "dense" && "space-y-2 rounded-xl border p-3",
    extra,
  );
}

/** Vertical rhythm between blocks: roomy breathes, dense packs. */
export function stackGap(ctx: RenderContext): string {
  const d = ctx.density ?? "regular";
  return d === "roomy" ? "gap-8" : d === "dense" ? "gap-2" : "gap-5";
}

/** Card heading size: very large for guided, small caps label for express. */
export function headingClass(ctx: RenderContext): string {
  const d = ctx.density ?? "regular";
  if (d === "roomy") return "text-2xl font-bold sm:text-3xl";
  if (d === "dense") return "text-xs font-bold uppercase tracking-wider text-muted";
  return ctx.large ? "text-2xl font-semibold" : "text-lg font-semibold";
}

/** Screen-level accent per mood. Token colours only, so light and dark themes both work. */
export const MOOD_STYLE: Record<Mood, { label: string; bar: string; tint: string; border: string; text: string }> = {
  calm: { label: "Calm", bar: "bg-sea", tint: "bg-sea/5", border: "border-sea/40", text: "text-sea" },
  thinking: { label: "Thinking", bar: "bg-amber", tint: "bg-amber/5", border: "border-amber/40", text: "text-amber" },
  alert: { label: "Needs you", bar: "bg-coral", tint: "bg-coral/5", border: "border-coral/50", text: "text-coral" },
  celebrate: { label: "Good news", bar: "bg-success", tint: "bg-success/10", border: "border-success/50", text: "text-success" },
  sorry: { label: "Gentle", bar: "bg-muted", tint: "bg-muted/5", border: "border-muted/40", text: "text-muted" },
};
