/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import type { Claim } from "@/core/types";
import { earlierClaims, situationFor, type Situation, type SituationPreview } from "@/genui/situation";

// The situation for a screen, from the store's facts (J-17). Used by /api/plan and the adaptive pages, so the first
// render and every "Adapt this screen" preview agree. `preview` is what the claimant said in the quiz: never saved.

interface ClaimLister {
  listClaimsFor(claimantId: string): Claim[];
}

/** Report screen: no claim yet, so only the clock, earlier claims and anything said in the quiz. */
export function reportSituation(store: ClaimLister, claimantId: string, now: Date, preview: readonly SituationPreview[] = []): Situation {
  return situationFor(null, now, { priorClaims: store.listClaimsFor(claimantId).length, preview });
}

/** Track screen: the claim's own facts. */
export function trackSituation(store: ClaimLister, claim: Claim, now: Date, preview: readonly SituationPreview[] = []): Situation {
  return situationFor(claim, now, { priorClaims: earlierClaims(store.listClaimsFor(claim.claimantId), claim), preview });
}
