/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-22, AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
import { z } from "zod";
import { policeReportDue, countdown } from "../core/deadlines";
import { formatSen } from "../core/money";
import { buildPins } from "../core/pins";
import { availableMoves, type Actor, type Status } from "../core/status";
import { checkStoredClaim } from "../core/policy";
import { INCIDENT_LABEL, type Claim, type HistoryRow, type Policy } from "../core/types";
import { TEXT } from "../i18n/en";
import { numberGuard } from "../genui/plan";
import { COVER_OR_PAYOUT } from "./draft";
import { callJsonChain, jsonSchemaOf, untrustedBlock, UNTRUSTED_RULE, type ChainDeps } from "./providers";

// AI review assistant for claims officers. The AI RECOMMENDS; the officer DECIDES. This module never changes a status
// and never writes to the database: it returns a ReviewResult and the officer presses the real button.
// Layers: (1) a checklist computed by code, (2) a model recommendation (live chain) or an offline mock,
// (3) code-side safety caps that win over the model, (4) numberGuard + promise check on every model-written string.

export type Recommendation = "approve" | "request_info" | "reject" | "escalate";
export type Confidence = "low" | "medium" | "high";

export interface ChecklistItem {
  key: "police" | "estimate" | "description" | "duplicate" | "injury" | "drivable" | "keywords" | "waiting" | "policy" | "cover" | "limit";
  label: string;
  ok: boolean;
  /** Informational rows (not a pass/fail test) are drawn neutrally and never block an approval. */
  info?: boolean;
  detail: string;
}

export interface ReviewResult {
  checklist: ChecklistItem[];
  recommendation: Recommendation;
  reasons: string[];
  questions: string[];
  /** Text the officer could put in the decision reason box. */
  draftReason: string;
  /** What to pre-fill for the recommended move (the questions, for request_info; else draftReason). */
  prefillReason: string;
  confidence: Confidence;
  source: "openrouter" | "anthropic" | "mock" | "fallback";
  /** Visible notes: downgrades by code, replaced text, "a human must write the final reason". */
  notes: string[];
  /** True when code replaced model text or the answer is low confidence: look closer before relying on it. */
  needsReview: boolean;
  /** Moves this officer can make right now, from availableMoves(). The UI only offers these. */
  allowedMoves: Status[];
}

export interface ReviewDeps extends ChainDeps {
  /** The officer asking. Without it allowedMoves is empty. */
  actor?: Actor;
  /** The policy the claim was filed under (D-38). Without it the checklist says "no policy linked". */
  policy?: Policy | null;
}

// ---------------------------------------------------------------- 1. checklist (code, not AI)

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * P6 (D-38): the policy items. A claim with no linked policy gets one neutral row. Otherwise the same pure check the claimant
 * saw at submit time runs again: the period, the plan's list of incident types, and the sum insured. Code only, no AI.
 */
function policyItems(claim: Claim, policy: Policy | null | undefined): ChecklistItem[] {
  if (!policy) return [{ key: "policy", label: TEXT["policy.check.policy"], ok: true, info: true, detail: TEXT["policy.check.noPolicy"] }];
  const { errors, flags } = checkStoredClaim(policy, claim);
  const typeFlag = flags.find((f) => f.code === "not_in_plan" || f.code === "needs_add_on");
  const limitFlag = flags.find((f) => f.code === "over_sum_insured");
  return [
    { key: "policy", label: TEXT["policy.check.policy"], ok: errors.length === 0, detail: errors[0]?.message ?? `Policy ${policy.policyNo} was active on the incident date.` },
    { key: "cover", label: TEXT["policy.check.cover"], ok: !typeFlag, detail: typeFlag?.text ?? TEXT["policy.check.ok"] },
    { key: "limit", label: TEXT["policy.check.limit"], ok: !limitFlag, detail: limitFlag?.text ?? TEXT["policy.check.ok"] },
  ];
}

export function buildChecklist(claim: Claim, now: Date, policy?: Policy | null): ChecklistItem[] {
  const due = policeReportDue(new Date(claim.incidentAt));
  const cd = countdown(due, now);
  const policeDetail = claim.policeReportFiled
    ? "A police report is on file. The filing time is not recorded, so Tenang cannot say if it was inside the 24 h window."
    : cd.overdue
      ? `No police report yet, and the 24 h window has passed (${cd.text}).`
      : `No police report yet. The 24 h window is still open (${cd.text}).`;
  const waitingDays = Math.max(0, Math.floor((now.getTime() - new Date(claim.updatedAt).getTime()) / DAY_MS));
  return [
    { key: "police", label: "Police report filed", ok: claim.policeReportFiled, detail: policeDetail },
    {
      key: "estimate",
      label: "Repair estimate present",
      ok: claim.estimatedSen != null,
      detail: claim.estimatedSen != null ? `Estimate on file: ${formatSen(claim.estimatedSen)}.` : "No repair estimate on file.",
    },
    {
      key: "description",
      label: "Description present",
      ok: claim.description.trim().length >= 40,
      detail: claim.description.trim().length >= 40 ? "The claimant described what happened." : "The description is missing or very short.",
    },
    {
      key: "duplicate",
      label: "Not a possible duplicate",
      ok: !claim.duplicateOf,
      detail: claim.duplicateOf ? `Same plate and incident day as ${claim.duplicateOf}.` : "No other claim shares this plate and incident day.",
    },
    {
      key: "injury",
      label: "No injury reported",
      ok: !claim.injured,
      detail: claim.injured ? "Someone was reported injured. Injury claims are not fast-approved." : "No injury reported.",
    },
    {
      key: "drivable",
      label: "Car drivable",
      ok: claim.drivable,
      detail: claim.drivable ? "The claimant says the car can be driven." : "The car cannot be driven (a tow may be needed).",
    },
    {
      key: "keywords",
      label: "No safety keywords",
      ok: claim.keywordHits.length === 0,
      detail: claim.keywordHits.length === 0 ? "No safety keywords matched." : `Keyword safety net matched: ${claim.keywordHits.join(", ")}.`,
    },
    {
      key: "waiting",
      label: "Time waiting",
      ok: true,
      info: true,
      detail: waitingDays === 0 ? "Last change was today." : `Last change was ${waitingDays} day${waitingDays === 1 ? "" : "s"} ago.`,
    },
    ...policyItems(claim, policy),
  ];
}

// ---------------------------------------------------------------- 2. offline mock

const SAFE_PLACEHOLDER = "<<officer to complete>>";
const SAFE_REASON = "The AI wrote something Tenang's rules blocked. Check the claim details yourself.";
const SAFE_QUESTION = "Could you add a little more detail about what happened?";

const FAIL_QUESTION: Partial<Record<ChecklistItem["key"], string>> = {
  police: "Could you send your police report reference?",
  estimate: "Could you upload a repair estimate from a workshop?",
  description: "Could you tell us more about what happened?",
};

function failing(list: ChecklistItem[]): ChecklistItem[] {
  return list.filter((i) => !i.ok && !i.info);
}

function questionsFor(list: ChecklistItem[]): string[] {
  return failing(list)
    .map((i) => FAIL_QUESTION[i.key])
    .filter((q): q is string => !!q)
    .slice(0, 3);
}

interface Core {
  recommendation: Recommendation;
  reasons: string[];
  questions: string[];
  draftReason: string;
  confidence: Confidence;
}

export function mockReview(checklist: ChecklistItem[]): Core {
  const bad = failing(checklist);
  const has = (k: ChecklistItem["key"]) => bad.some((i) => i.key === k);
  if (bad.length === 0) {
    return {
      recommendation: "approve",
      reasons: ["Every check on the list passed.", "Nothing here points to a problem, but only a person can decide."],
      questions: [],
      draftReason: "I checked the details and documents on file and approve this claim.",
      confidence: "low",
    };
  }
  const recommendation: Recommendation = has("injury") || has("duplicate") || has("policy") || has("cover") || has("limit") ? "escalate" : "request_info";
  return {
    recommendation,
    reasons: bad.map((i) => i.detail).slice(0, 4),
    questions: recommendation === "request_info" ? questionsFor(checklist) : [],
    draftReason: recommendation === "request_info" ? questionsFor(checklist).join(" ") || SAFE_QUESTION : "",
    confidence: "medium",
  };
}

// ---------------------------------------------------------------- 3. live model

const ReviewOut = z.object({
  recommendation: z.enum(["approve", "request_info", "reject", "escalate"]),
  reasons: z.array(z.string().max(200)).max(4),
  questionsForClaimant: z.array(z.string().max(200)).max(3),
  draftReason: z.string().max(600),
  confidence: z.enum(["low", "medium", "high"]),
});

const SYSTEM = [
  "You assist a motor-insurance claims officer who reviews one claim. You RECOMMEND; the officer decides. You never change anything.",
  "Return one JSON object: recommendation (approve, request_info, reject or escalate), reasons (at most 4 short plain sentences), questionsForClaimant (at most 3 short questions, only when recommendation is request_info), draftReason (2 short sentences the officer could use as the decision reason), confidence (low, medium or high).",
  "approve: the checklist is clean and nothing looks wrong. request_info: something specific is missing. reject: the claim clearly cannot proceed. escalate: injury, a possible duplicate, or anything a senior colleague should see.",
  "Use only the checklist and the claimant's words. Never invent facts. Never promise or confirm money, a payout, cover, or who is at fault or liable. Never write any number, amount or date.",
  UNTRUSTED_RULE,
].join("\n");

type PromptClaim = Pick<Claim, "what" | "status" | "description">;

/** Exported for tests: the claimant's words (and any reply they gave an officer) appear only inside the delimited block. */
export function buildReviewPrompt(claim: PromptClaim, checklist: ChecklistItem[], replies: string[] = []): { system: string; user: string } {
  const lines = checklist.map((i) => `- ${i.label}: ${i.info ? "(info)" : i.ok ? "yes" : "NO"}`).join("\n");
  const words = [claim.description, ...replies.map((r) => `Reply to officer: ${r}`)].join("\n\n");
  return {
    system: SYSTEM,
    user: `Incident type: ${INCIDENT_LABEL[claim.what]}\nClaim status: ${claim.status}\nChecklist (computed by code):\n${lines}\n\nClaimant's own words:\n${untrustedBlock(words)}`,
  };
}

// ---------------------------------------------------------------- 4. code-side caps and text guards

const DOWNGRADE_PREFIX = "Downgraded by Tenang's rules:";

/** Code wins over the AI: an approval is never kept when someone is injured, it is a duplicate, the policy check raised a cover flag, or the police report is missing. */
export function applySafetyCaps(core: Core, claim: Pick<Claim, "injured" | "duplicateOf" | "policeReportFiled">, checklist: ChecklistItem[]): { core: Core; notes: string[] } {
  const notes: string[] = [];
  let out = core;
  if (core.recommendation === "approve") {
    if (claim.injured || claim.duplicateOf) {
      const why = claim.injured ? "someone was reported injured" : "this looks like a duplicate of another claim";
      notes.push(`${DOWNGRADE_PREFIX} ${why}, so this is not approved on the AI's say-so. Escalate it to a senior colleague.`);
      out = { ...core, recommendation: "escalate", reasons: failing(checklist).map((i) => i.detail).slice(0, 4), questions: [], draftReason: "" };
    } else if (checklist.some((i) => (i.key === "policy" || i.key === "cover" || i.key === "limit") && !i.ok && !i.info)) {
      notes.push(`${DOWNGRADE_PREFIX} the policy check raised a flag (the incident date, the plan or the sum insured), so this is not approved on the AI's say-so. Escalate it to a senior colleague.`);
      out = { ...core, recommendation: "escalate", reasons: failing(checklist).map((i) => i.detail).slice(0, 4), questions: [], draftReason: "" };
    } else if (!claim.policeReportFiled) {
      notes.push(`${DOWNGRADE_PREFIX} no police report is on file, so ask the claimant for it before deciding.`);
      const q = FAIL_QUESTION.police as string;
      out = { ...core, recommendation: "request_info", reasons: failing(checklist).map((i) => i.detail).slice(0, 4), questions: [q], draftReason: q };
    }
  }
  if (out.recommendation === "reject") notes.push("A human must write the final reason for a rejection. The text below is only a starting point.");
  return { core: out, notes };
}

/** True when model text carries a number that is not pinned, or promises cover, liability or money. */
function blocked(text: string, allowed: string[]): boolean {
  return !numberGuard([text], allowed).ok || COVER_OR_PAYOUT.test(text) || /\bRM\b|\bMYR\b|[$£€]/i.test(text);
}

function guardText(core: Core, allowed: string[]): { core: Core; replaced: boolean } {
  let replaced = false;
  const fix = (text: string, safe: string) => {
    if (!blocked(text, allowed)) return text;
    replaced = true;
    return safe;
  };
  return {
    core: {
      ...core,
      reasons: core.reasons.map((r) => fix(r, SAFE_REASON)),
      questions: core.questions.map((q) => fix(q, SAFE_QUESTION)),
      draftReason: fix(core.draftReason, SAFE_PLACEHOLDER),
    },
    replaced,
  };
}

function hasProvider(deps: ChainDeps): boolean {
  const or = deps.openrouter === undefined ? !!process.env.OPENROUTER_API_KEY : !!deps.openrouter;
  const an = deps.anthropic === undefined ? !!process.env.ANTHROPIC_API_KEY : !!deps.anthropic;
  return or || an;
}

function prefillFor(core: Core): string {
  if (core.recommendation === "request_info" && core.questions.length > 0) return core.questions.map((q) => `- ${q}`).join("\n");
  return core.draftReason;
}

/** Never throws. Checklist by code; recommendation by the model (or the offline mock); caps and guards by code. */
export async function reviewClaim(claim: Claim, history: HistoryRow[], now: Date, deps: ReviewDeps = {}): Promise<ReviewResult> {
  const { actor, policy, ...chain } = deps;
  const checklist = buildChecklist(claim, now, policy);
  const allowedMoves: Status[] = actor
    ? availableMoves({ status: claim.status, claimantId: claim.claimantId, assigneeId: claim.assigneeId }, actor).map((m) => m.to)
    : [];
  let source: ReviewResult["source"] = "mock";
  let core: Core = mockReview(checklist);
  let allowed: string[] = [];
  const notes: string[] = [];
  let needsReview = false;
  try {
    allowed = buildPins(claim, history, now).numbers;
    if (hasProvider(chain)) {
      source = "fallback";
      const replies = history.filter((h) => (h.kind ?? "status") === "status" && h.fromStatus === "info_requested" && h.toStatus === "in_review" && h.reason).map((h) => h.reason as string);
      const { system, user } = buildReviewPrompt(claim, checklist, replies);
      const res = await callJsonChain({ system, user, schema: ReviewOut, jsonSchema: jsonSchemaOf(ReviewOut), toolName: "review_claim" }, chain);
      if (res) {
        source = res.source;
        const o = res.data;
        core = { recommendation: o.recommendation, reasons: o.reasons, questions: o.questionsForClaimant, draftReason: o.draftReason.trim(), confidence: o.confidence };
      }
    }
    if (source === "fallback") notes.push("The AI did not answer, so this is an offline suggestion from Tenang's checklist.");
  } catch {
    source = "fallback";
    core = mockReview(checklist);
  }
  // Model text is checked before the caps so the caps' own (code-written) text is never second-guessed.
  if (source === "openrouter" || source === "anthropic") {
    const g = guardText(core, allowed);
    core = g.core;
    if (g.replaced) {
      needsReview = true;
      notes.push("Some AI text was replaced because it contained a number or a promise that Tenang does not allow.");
    }
  }
  const capped = applySafetyCaps(core, claim, checklist);
  if (capped.notes.some((n) => n.startsWith(DOWNGRADE_PREFIX))) needsReview = true;
  notes.push(...capped.notes);
  core = capped.core;
  if (core.confidence === "low") needsReview = true;
  return { checklist, ...core, prefillReason: prefillFor(core), source, notes, needsReview, allowedMoves };
}
