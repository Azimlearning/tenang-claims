/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-07
 * Human review: — — (pending)
 */
import type { AiHint, Claim } from "../core/types";
import { z } from "zod";
import { scanKeywords } from "../core/keywords";
import { INCIDENT_LABEL } from "../core/types";
import { callJsonChain, jsonSchemaOf, untrustedBlock, UNTRUSTED_RULE, type ChainDeps } from "./providers";

// AI triage hint for officers (practice-repo idea, ported). Shown labelled; never changes the urgency score (D-09).
// Live chain (OpenRouter → Anthropic) lives in providers.ts. This offline mock is the safe fallback
// and must stay: the demo never depends on the network.

export function mockTriage(claim: Pick<Claim, "description" | "injured" | "drivable" | "policeReportFiled" | "estimatedSen" | "plate"> & Partial<Pick<Claim, "what" | "line">>): AiHint {
  const kw = scanKeywords(claim.description);
  // Same rule as the live prompt: a fire or a break-in is high, like an injury (D-29).
  const highKind = claim.what === "house_fire" || claim.what === "break_in";
  const high = claim.injured || kw.injured || highKind;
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

// ---------------------------------------------------------------- live chain

const REVIEW_THRESHOLD = 0.6; // below this the officer sees "needs review" (practice repo's rule)
const RANK = { low: 0, medium: 1, high: 2 } as const;

const TriageOut = z.object({
  suggestedPriority: z.enum(["low", "medium", "high"]),
  summary: z.string().min(1).max(160),
  missingInfo: z.array(z.string().max(80)).max(5),
  confidence: z.number().min(0).max(1),
});
type TriageClaim = Pick<Claim, "what" | "description" | "injured" | "drivable" | "policeReportFiled" | "estimatedSen" | "plate"> & Partial<Pick<Claim, "line">>;

const SYSTEM = [
  "You help a claims officer triage a new claim, for car (motor) or home (property) insurance. You write a short hint for the officer. The officer decides everything.",
  "Return one JSON object: suggestedPriority (low, medium or high), summary (one plain sentence, 160 characters at most), missingInfo (at most 5 short items the officer still needs), confidence (0 to 1; use a low value for vague claims).",
  "high: anyone injured, fire, break-in or theft, or a vulnerable person. medium: car not drivable, significant damage. low: minor damage, documents only.",
  "Use only what the claim says. Never invent facts. Never say whether the claim is covered, who is at fault, or what will be paid.",
  UNTRUSTED_RULE,
].join("\n");

/** Exported so tests can check that claimant text only ever appears inside the delimited block. */
export function buildTriagePrompt(claim: TriageClaim): { system: string; user: string } {
  const home = claim.line === "property";
  const facts = [
    `Cover: ${home ? "home (property)" : "car (motor)"}`,
    `Incident type: ${INCIDENT_LABEL[claim.what]}`,
    `Claimant ticked injured: ${claim.injured ? "yes" : "no"}`,
    ...(home ? [] : [`Claimant ticked car drivable: ${claim.drivable ? "yes" : "no"}`]),
    `Police report filed: ${claim.policeReportFiled ? "yes" : "no"}`,
    `Repair estimate provided: ${claim.estimatedSen == null ? "no" : "yes"}`,
  ].join("\n");
  return { system: SYSTEM, user: `${facts}\n\nClaimant's own words:\n${untrustedBlock(claim.description)}` };
}

/** Never throws. Chain → AiHint; chain null → the offline mock, labelled "fallback" and flagged for review. */
export async function triageClaim(claim: Claim, deps?: ChainDeps): Promise<AiHint> {
  try {
    const { system, user } = buildTriagePrompt(claim);
    const res = await callJsonChain({ system, user, schema: TriageOut, jsonSchema: jsonSchemaOf(TriageOut), toolName: "triage_hint" }, deps);
    if (res) {
      const out = res.data;
      // Keyword safety net, raise-only (practice repo idea): a stated injury is never triaged below high.
      const mustBeHigh = claim.injured || scanKeywords(claim.description).injured;
      const priority = mustBeHigh && RANK[out.suggestedPriority] < RANK.high ? "high" : out.suggestedPriority;
      return { ...out, suggestedPriority: priority, source: res.source, needsReview: out.confidence < REVIEW_THRESHOLD };
    }
  } catch {
    // fall through to the mock
  }
  return { ...mockTriage(claim), source: "fallback", needsReview: true };
}
