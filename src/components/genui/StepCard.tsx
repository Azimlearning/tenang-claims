/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Send } from "lucide-react";
import { INCIDENT_LABEL, type IncidentKind } from "../../core/types";
import type { FieldId } from "../../genui/plan";
import { fmtDateTime, fromLocalInput } from "../claimant/format";
import { Button, cx } from "../ui/primitives";
import FieldControl from "./fields";
import { FIELD_META, PLAIN_HELP, wizardOrder } from "./fieldMeta";
import PinLock from "./PinLock";
import { useReportForm, type FormValues } from "./reportForm";
import { shell, type BlockProps } from "./context";

// StepCard: ONE big question per screen (the "one step at a time" persona). The model sets tone, depth and pictures;
// requiredFields and legal lines are pinned. Order: what, when, where, plate (or address), injured, drivable (car only),
// police, description, estimate, review & submit.

function answerText(field: FieldId, v: FormValues): string {
  switch (field) {
    case "what": return v.what ? INCIDENT_LABEL[v.what as IncidentKind] : "";
    case "when": return v.when ? fmtDateTime(fromLocalInput(v.when)) : "";
    case "injured": case "drivable": case "police": return v[field] === "yes" ? "Yes" : v[field] === "no" ? "No" : field === "police" ? "Not answered" : "";
    case "estimate": return v.estimate.trim() ? `RM ${v.estimate.trim()}` : "None given";
    default: return (v as unknown as Record<string, string>)[field] ?? "";
  }
}

export default function StepCard({ slots, ctx }: BlockProps) {
  const f = useReportForm();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus(); // move focus to the new question for screen-reader and keyboard users
  }, [step]);

  if (!f) return null;
  const order = wizardOrder(f.values.line);
  const TOTAL = order.length + 1;
  const required = (slots.requiredFields as FieldId[]) ?? [];
  const legal = (slots.legal as string[]) ?? [];
  const pictures = slots.picture === true;
  const gentle = slots.helperTone === "gentle";
  const detailed = slots.explainDepth === "detailed";
  const review = step === order.length;
  const field = order[step];
  const meta = review ? null : FIELD_META[field];
  const roomy = ctx.density === "roomy";

  function next() {
    if (!review && !f!.validate([field], required)) return;
    setStep((s) => Math.min(s + 1, TOTAL - 1));
  }

  return (
    <section aria-label="Report an accident, one step at a time" className={shell(ctx)}>
      <div className="space-y-6">
      <div className="space-y-2">
        <p className="font-semibold" aria-live="polite">Step {step + 1} of {TOTAL}</p>
        <div role="progressbar" aria-label="Progress" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step + 1} className={cx("overflow-hidden rounded-full bg-line", roomy ? "h-4" : "h-2.5")}>
          <div className="h-full rounded-full bg-sea transition-all" style={{ width: `${((step + 1) / TOTAL) * 100}%` }} />
        </div>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (review) void f.submit(required);
          else next();
        }}
        className="space-y-6"
      >
        <div className="space-y-2">
          <h2 id="step-question" ref={heading} tabIndex={-1} className={cx("font-bold outline-none", roomy ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl")}>
            {review ? "Check your answers" : meta!.question}
          </h2>
          <p className="text-muted">
            {review
              ? "Everything looks right? You can change any answer before you send."
              : `${gentle ? "No rush. " : ""}${ctx.plain ? PLAIN_HELP[field] : detailed ? meta!.detailed : meta!.short}${required.includes(field) ? "" : " (Optional)"}`}
          </p>
        </div>

        {review ? (
          <dl className="divide-y divide-line rounded-2xl border border-line">
            {order.map((fid, i) => (
              <div key={fid} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3">
                <dt className="w-full font-semibold sm:w-56">{FIELD_META[fid].label}</dt>
                <dd className="min-w-0 flex-1 break-words">
                  {answerText(fid, f.values) || <span className="text-muted">Not answered</span>}
                  {f.errors[fid] && <span role="alert" className="block font-medium">{f.errors[fid]}</span>}
                </dd>
                <Button type="button" variant="ghost" className="px-3 py-1 text-sm" onClick={() => setStep(i)}>
                  Change<span className="sr-only"> {FIELD_META[fid].label}</span>
                </Button>
              </div>
            ))}
          </dl>
        ) : (
          <FieldControl field={field} variant="step" pictures={pictures} labelledBy="step-question" />
        )}

        {f.serverError && <p role="alert" className="rounded-xl border border-coral bg-coral/10 p-3 font-medium">{f.serverError}</p>}

        <div className={cx("flex gap-3", step === 0 ? "justify-end" : "justify-between")}>
          {step > 0 && (
            <Button type="button" variant="secondary" className="px-5 py-3 text-lg" onClick={() => setStep((s) => s - 1)}>
              <ChevronLeft aria-hidden size={22} /> Back
            </Button>
          )}
          {review ? (
            <Button type="submit" className="px-6 py-3 text-lg" disabled={f.submitting}>
              <Send aria-hidden size={20} /> {f.submitting ? "Sending…" : "Submit my claim"}
            </Button>
          ) : (
            <Button type="submit" className="px-6 py-3 text-lg">
              Next <ChevronRight aria-hidden size={22} />
            </Button>
          )}
        </div>
      </form>

      {legal.map((l) => (
        <p key={l} className="text-sm text-muted">
          {l} <PinLock what="legal text" />
        </p>
      ))}
      </div>
    </section>
  );
}
