/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-12
 * Human review: — — (pending)
 */
import type { UrgencyBand } from "../../core/urgency";

// Band → Badge tone, shared by the claimant card and the report-form preview.
export const BAND_TONE = { high: "danger", medium: "warning", low: "sea" } as const satisfies Record<UrgencyBand, string>;
