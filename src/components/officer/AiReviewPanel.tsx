"use client";
/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-22
 * Human review: — — (pending)
 */
import { useState } from "react";
import { Check, Info, LoaderCircle, Sparkles, X } from "lucide-react";
import type { Recommendation, ReviewResult } from "@/ai/review";
import { Button, cx } from "../ui/primitives";
import { ClaimActions, type MoveView, type Prefill } from "./ClaimActions";

// The AI suggests, the officer decides. This panel only reads: "Use this suggestion" pre-fills the real action form
// (via ClaimActions' prefill prop) and never submits. Not shown to managers (the page decides).

const TARGET: Record<Recommendation, MoveView["to"] | null> = { approve: "approved", request_info: "info_requested", reject: "rejected", escalate: null };
const HEADLINE: Record<Recommendation, string> = {
  approve: "AI suggests: Approve",
  request_info: "AI suggests: Request info",
  reject: "AI suggests: Reject",
  escalate: "AI suggests: Escalate",
};
const FRAME: Record<Recommendation, string> = {
  approve: "border-success",
  request_info: "border-amber",
  reject: "border-coral",
  escalate: "border-coral",
};
const SOURCE_LABEL = { openrouter: "Live AI (Nemotron)", anthropic: "Live AI (Claude)", mock: "Offline suggestion", fallback: "Offline suggestion" } as const;
const CONFIDENCE_LABEL = { low: "Low confidence", medium: "Medium confidence", high: "High confidence" } as const;

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center rounded-full border border-line bg-card px-2.5 py-0.5 text-xs font-semibold text-ink", className)}>{children}</span>;
}

export function AiReviewPanel({ claimId, onUse }: { claimId: string; onUse: (p: Omit<Prefill, "nonce">) => void }) {
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<ReviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/review`, { method: "POST" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? `Request failed (${res.status}).`);
        return;
      }
      setReview(((await res.json()) as { review: ReviewResult }).review);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const target = review ? TARGET[review.recommendation] : null;
  const canUse = !!review && !!target && review.allowedMoves.includes(target);
  const mustTakeOn = !!review && !!target && !canUse && review.allowedMoves.includes("in_review");

  return (
    <section aria-label="AI review assistant" className="space-y-3 rounded-xl border border-line bg-page p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Sparkles className="h-4 w-4 text-sea" aria-hidden="true" /> AI review assistant
        </h3>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void run()}>
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
          {busy ? "Reviewing…" : review ? "Review again" : "Review with AI"}
        </Button>
      </div>
      <p className="text-xs text-muted">The AI suggests. You decide. Nothing is sent or changed until you press a button.</p>

      {error && (
        <p role="alert" className="rounded-lg border border-coral bg-card px-3 py-2 text-sm text-ink">
          {error}
        </p>
      )}

      {review && (
        <div className="space-y-3" aria-live="polite">
          <ul className="space-y-1.5 text-sm">
            {review.checklist.map((i) => (
              <li key={i.key} className="flex items-start gap-2">
                {i.info ? (
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-label="Info" />
                ) : i.ok ? (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-label="Passed" />
                ) : (
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-label="Not passed" />
                )}
                <span>
                  <span className="font-medium text-ink">{i.label}</span>
                  <span className="block text-xs text-muted">{i.detail}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className={cx("space-y-2 rounded-xl border-2 bg-card p-3", FRAME[review.recommendation])}>
            <p className="text-lg font-semibold text-ink">{HEADLINE[review.recommendation]}</p>
            <div className="flex flex-wrap gap-2">
              <Chip>{CONFIDENCE_LABEL[review.confidence]}</Chip>
              <Chip>{SOURCE_LABEL[review.source]}</Chip>
              {review.needsReview && <Chip className="border-amber">Look closely</Chip>}
            </div>
            {review.reasons.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-5 text-sm text-ink">
                {review.reasons.map((r, n) => (
                  <li key={n}>{r}</li>
                ))}
              </ul>
            )}
            {review.questions.length > 0 && (
              <div className="text-sm text-ink">
                <p className="font-medium">Questions for the claimant</p>
                <ul className="list-disc space-y-0.5 pl-5">
                  {review.questions.map((q, n) => (
                    <li key={n}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
            {review.notes.map((n, k) => (
              <p key={k} role="note" className="rounded-lg border border-amber bg-page px-3 py-2 text-sm text-ink">
                {n}
              </p>
            ))}

            {review.recommendation === "escalate" ? (
              <p className="text-sm text-muted">There is no escalate button. Show this claim to a senior colleague or your manager before you decide.</p>
            ) : canUse && target ? (
              <Button type="button" onClick={() => onUse({ to: target, reason: review.prefillReason })}>
                Use this suggestion
              </Button>
            ) : mustTakeOn ? (
              <p className="text-sm font-medium text-ink">Take the claim on first, then use this suggestion.</p>
            ) : (
              <p className="text-sm text-muted">That move is not available to you on this claim right now.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** The panel above the real action buttons, sharing one pre-fill. Rendered for officers only. */
export function ReviewAndActions({ claimId, moves, canReview = true }: { claimId: string; moves: MoveView[]; /** Only the officer handling the claim may run the review (S-15). */ canReview?: boolean }) {
  const [prefill, setPrefill] = useState<Prefill | null>(null);
  return (
    <div className="space-y-4">
      {canReview && <AiReviewPanel claimId={claimId} onUse={(p) => setPrefill((cur) => ({ ...p, nonce: (cur?.nonce ?? 0) + 1 }))} />}
      <ClaimActions claimId={claimId} moves={moves} prefill={prefill} />
    </div>
  );
}
