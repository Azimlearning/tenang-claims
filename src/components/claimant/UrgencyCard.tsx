/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-12
 * Human review: — — (pending)
 */
import { BAND_LABEL, claimUrgency } from "../../core/urgency";
import type { Claim } from "../../core/types";
import { numberGuard } from "../../genui/plan";
import { Badge, Card } from "../ui/primitives";
import { BAND_TONE } from "./bandTone";

// Claimant-facing priority. The official band comes ONLY from claimUrgency() (same inputs as the officer queue).
// The AI suggestion is shown in its own box, never as the official priority, and is never reconciled with it.

export default function UrgencyCard({ claim, now, pinnedNumbers }: { claim: Claim; now: Date; pinnedNumbers: string[] }) {
  const { band, reasons } = claimUrgency(claim, now);
  const hint = claim.aiHint;
  // Hide the AI summary when an officer still has to check it, or when it carries a number that is not pinned.
  const summaryOk = !!hint && !hint.needsReview && numberGuard([hint.summary], pinnedNumbers).ok;

  return (
    <Card className="space-y-3" aria-labelledby="urgency-heading">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="urgency-heading" className="text-lg font-semibold">Priority</h2>
        <Badge tone={BAND_TONE[band]} className="text-sm">{BAND_LABEL[band]}</Badge>
      </div>
      {reasons.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Why this priority">
          {reasons.map((r) => (
            <li key={r.code} className="rounded-full border border-line px-2.5 py-0.5 text-sm">{r.label}</li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted">
        This is how we sort claims. Higher priority is looked at sooner. It never changes what you are owed.
      </p>

      {hint && (
        <section aria-label="AI suggestion" className="space-y-1 rounded-xl border border-dashed border-line bg-sand/30 p-3">
          <h3 className="text-sm font-semibold">AI suggestion (an assistant&apos;s guess, checked by an officer)</h3>
          {summaryOk ? (
            <p className="text-sm">
              <span className="font-medium">Suggested priority: {BAND_LABEL[hint.suggestedPriority]}.</span> {hint.summary}
            </p>
          ) : (
            <p className="text-sm text-muted">The AI suggestion is waiting for an officer to check it.</p>
          )}
        </section>
      )}
    </Card>
  );
}
