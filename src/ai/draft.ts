/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-07
 * Human review: — — (pending)
 */
import type { Claim } from "../core/types";

// AI-drafted message to the claimant (practice-repo idea): the officer edits it and sends it as the reason.
// A human always sends it. Drafts must never confirm cover, liability or payout amounts.
// STUB: the AI lane adds the live chain; this template is the safe fallback.

export type DraftKind = "info_requested" | "approved" | "rejected";

export interface Draft {
  text: string;
  source: "openrouter" | "anthropic" | "template";
}

export function templateDraft(kind: DraftKind, claim: Pick<Claim, "claimantName" | "policeReportFiled">): Draft {
  const hello = `Hi ${claim.claimantName},`;
  const text = {
    info_requested: claim.policeReportFiled
      ? `${hello} thanks for your report. Could you upload clear photos of the damage and the other vehicle's number plate, if you have it?`
      : `${hello} thanks for your report. Could you send us your police report reference, and photos of the damage?`,
    approved: `${hello} we have reviewed your claim and approved the repair. Your officer will contact you about the workshop next.`,
    rejected: `${hello} we have reviewed your claim and cannot approve it. The reason is: <<officer to complete>>. You can reply if you think we missed something.`,
  }[kind];
  return { text, source: "template" };
}

export async function draftMessage(kind: DraftKind, claim: Claim): Promise<Draft> {
  return templateDraft(kind, claim);
}
