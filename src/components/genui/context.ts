/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import type { Mood } from "../../genui/plan";

// What every catalog component gets besides its slots. Slots decide the content; context only decides how big Nyu is.
export interface RenderContext {
  /** Nyu: large and chatty (one-step users), small corner avatar (hurry users), or medium. */
  buddy: "large" | "medium" | "corner";
  /** Page-level mood (e.g. celebrate when approved) that wins over the plan's own mood. */
  moodOverride?: Mood;
}

export interface BlockProps {
  slots: Record<string, unknown>;
  ctx: RenderContext;
}
