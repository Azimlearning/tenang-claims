/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-26
 * Human review: — — (pending)
 */
import type { Claim, User } from "../core/types";

// What a claimant may see in claim JSON (S-02, S-14, D-40). Staff-only fields are dropped:
// `duplicateOf` (another claimant's claim id), `aiHint` and `keywordHits` (triage for officers), `assigneeId`.
// `assigneeName` stays because the claimant's tracker shows who is handling the claim. No claimant screen reads the dropped fields.

export type ClaimantClaim = Omit<Claim, "duplicateOf" | "aiHint" | "keywordHits" | "assigneeId">;

export function forClaimant(claim: Claim): ClaimantClaim {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { duplicateOf, aiHint, keywordHits, assigneeId, ...rest } = claim;
  return rest;
}

/** The claim as this person may see it in an API response: claimants get the trimmed shape, staff the whole claim. */
export function claimFor(user: Pick<User, "role">, claim: Claim): Claim | ClaimantClaim {
  return user.role === "claimant" ? forClaimant(claim) : claim;
}
