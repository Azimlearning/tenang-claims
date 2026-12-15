/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-07
 * Human review: — — (pending)
 */
import type { AiHint, Claim } from "../core/types";
import { scanKeywords } from "../core/keywords";

// AI triage hint for officers (practice-repo idea, ported). Shown labelled; never changes the urgency score (D-09).
// STUB: the AI lane adds the live chain (OpenRouter → Anthropic). This offline mock is the safe fallback
// and must stay: the demo never depends on the network.

export function mockTriage(claim: Pick<Claim, "description" | "injured" | "drivable" | "policeReportFiled" | "estimatedSen" | "plate">): AiHint {
  const kw = scanKeywords(claim.description);
  const high = claim.injured || kw.injured;
  const medium = !claim.drivable || kw.notDrivable || (claim.estimatedSen ?? 0) >= 300000;
  const missing: string[] = [];
  if (!claim.policeReportFiled) missing.push("Police report");
  if (claim.estimatedSen == null) missing.push("Repair estimate");
  if (claim.description.trim().length < 40) missing.push("More detail on what happened");
  const firstSentence = claim.description.split(/(?<=[.!?])\s/)[0]?.slice(0, 120) ?? "";
  return {
    suggestedPriority: high ? "high" : medium ? "medium" : "low",
    summary: firstSentence || "No description given.",
    missingInfo: missing,
    confidence: 0.5,
    source: "mock",
    needsReview: true,
  };
}

/** Never throws. Live providers come later; until then this is the mock. */
export async function triageClaim(claim: Claim): Promise<AiHint> {
  return mockTriage(claim);
}
