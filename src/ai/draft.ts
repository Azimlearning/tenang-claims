/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-07
 * Human review: — — (pending)
 */
import { z } from "zod";
import type { Claim } from "../core/types";
import { callJsonChain, jsonSchemaOf, untrustedBlock, UNTRUSTED_RULE, type ChainDeps } from "./providers";

// AI-drafted message to the claimant (practice-repo idea): the officer edits it and sends it as the reason.
// A human always sends it. Drafts must never confirm cover, liability or payout amounts.
// Live chain in providers.ts; the template below is the safe fallback. Every live draft is checked by code (see unsafeDraft).

export type DraftKind = "info_requested" | "approved" | "rejected";

export interface Draft {
  text: string;
  source: "openrouter" | "anthropic" | "template";
}

export function templateDraft(kind: DraftKind, claim: Pick<Claim, "claimantName" | "policeReportFiled"> & Partial<Pick<Claim, "line">>): Draft {
  const hello = `Hi ${claim.claimantName},`;
  const home = claim.line === "property";
  const text = {
    info_requested: home
      ? `${hello} thanks for your report. Could you send us clear photos of the damage and any receipts or proof of what was lost or damaged?${claim.policeReportFiled ? "" : " If it was a break-in or theft, please also send your police report reference."}`
      : claim.policeReportFiled
        ? `${hello} thanks for your report. Could you upload clear photos of the damage and the other vehicle's number plate, if you have it?`
        : `${hello} thanks for your report. Could you send us your police report reference, and photos of the damage?`,
    approved: `${hello} we have reviewed your claim and approved the repair. Your officer will contact you about the workshop next.`,
    rejected: `${hello} we have reviewed your claim and cannot approve it. The reason is: <<officer to complete>>. You can reply if you think we missed something.`,
  }[kind];
  return { text, source: "template" };
}

// ---------------------------------------------------------------- live chain

const DraftOut = z.object({ message: z.string().min(20).max(520) });

const GOAL: Record<DraftKind, string> = {
  info_requested: "Ask the claimant, kindly and specifically, for the missing items (for example photos, the other vehicle's number plate, or a police report reference).",
  approved: `Tell the claimant the officer has reviewed the claim and made a decision, and that the officer will contact them about next steps. Do not mention any amount.`,
  rejected: `Tell the claimant, kindly, that the officer has reviewed the claim and cannot approve it. Do not give or guess a reason: write exactly <<officer to complete>> where the reason goes. Say they can reply if they think something was missed.`,
};

// Home claims (D-30): the same kind of ask, but there is no other vehicle.
const HOME_INFO_GOAL = "Ask the claimant, kindly and specifically, for the missing items (for example photos of the damage, receipts or proof of what was lost, or a police report reference for a break-in or theft).";

const SYSTEM = [
  "You draft a short message from an insurance claims officer to a claimant. The officer will read and edit it before sending.",
  "Write in plain, warm, simple English, at most 4 short sentences. Do not include a greeting or a sign-off: they are added for you.",
  "Never confirm cover, never say who is at fault, never mention any payout or money amount, and never write any number or date.",
  UNTRUSTED_RULE,
  'Return one JSON object: {"message": "..."}',
].join("\n");

/** Exported for tests: claimant text appears only inside the delimited block. */
export function buildDraftPrompt(kind: DraftKind, claim: Pick<Claim, "description" | "policeReportFiled" | "estimatedSen"> & Partial<Pick<Claim, "line">>): { system: string; user: string } {
  const facts = `Police report on file: ${claim.policeReportFiled ? "yes" : "no"}. Repair estimate on file: ${claim.estimatedSen == null ? "no" : "yes"}.`;
  const goal = kind === "info_requested" && claim.line === "property" ? HOME_INFO_GOAL : GOAL[kind];
  return { system: SYSTEM, user: `Goal: ${goal}\n${facts}\n\nClaimant's own words:\n${untrustedBlock(claim.description)}` };
}

// Code-side guard on the model's text (the model can never be trusted to follow "never").
export const COVER_OR_PAYOUT =/\b(covered|coverage|liable|liability|not at fault|at fault|will pay|we'll pay|payout|pay out|reimburs|compensat|guarantee|settlement)\b/i;

/** True if the draft has any digit (so no amounts, dates or deadlines), or promises cover, fault or payment. */
export function unsafeDraft(text: string): boolean {
  return /\d/.test(text) || /\bRM\b|\bMYR\b|[$£€]/i.test(text) || COVER_OR_PAYOUT.test(text);
}

/** Never throws. Live draft if the chain answers and the guard passes; otherwise the template. */
export async function draftMessage(kind: DraftKind, claim: Claim, deps?: ChainDeps): Promise<Draft> {
  try {
    const { system, user } = buildDraftPrompt(kind, claim);
    const res = await callJsonChain({ system, user, schema: DraftOut, jsonSchema: jsonSchemaOf(DraftOut), toolName: "draft_message" }, deps);
    if (res) {
      const text = `Hi ${claim.claimantName},\n\n${res.data.message.trim()}`;
      if (text.length <= 600 && !unsafeDraft(res.data.message)) return { text, source: res.source };
    }
  } catch {
    // fall through to the template
  }
  return templateDraft(kind, claim);
}
