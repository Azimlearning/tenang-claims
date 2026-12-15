/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { Check } from "lucide-react";
import { fmtDateTime } from "../claimant/format";
import { cx } from "../ui/primitives";
import type { BlockProps } from "./context";

// Parcel-tracker feel. Steps and history rows are pinned (core/pins); the model only picks dots vs timeline.
interface Step { status: string; label: string; reached: boolean; current: boolean }
interface Row { from: string | null; to: string; who: string; reason: string | null; at: string }

function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex items-start" aria-label="Claim progress">
      {steps.map((s, i) => (
        <li key={s.status} aria-current={s.current ? "step" : undefined} className="relative flex flex-1 flex-col items-center gap-1 text-center">
          {i > 0 && <span aria-hidden className={cx("absolute left-[-50%] top-3 h-1 w-full", s.reached ? "bg-sea" : "bg-line")} />}
          <span
            className={cx(
              "relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2",
              s.current ? "border-sea bg-sea text-white ring-4 ring-sea/25" : s.reached ? "border-sea bg-sea text-white" : "border-line bg-card",
            )}
          >
            {s.reached && <Check aria-hidden size={14} strokeWidth={3} />}
          </span>
          <span className={cx("text-xs sm:text-sm", s.current ? "font-bold" : "text-muted")}>
            {s.label}
            <span className="sr-only">{s.current ? " (current)" : s.reached ? " (done)" : " (not yet)"}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function RowText({ r }: { r: Row }) {
  return (
    <>
      <p className="font-semibold">
        {r.from ? `${r.from} → ${r.to}` : r.to}
      </p>
      <p className="text-sm text-muted">
        {r.who} · <time dateTime={r.at}>{fmtDateTime(r.at)}</time>
      </p>
      {r.reason && <p className="mt-1">{r.reason}</p>}
    </>
  );
}

export default function ClaimTracker({ slots }: BlockProps) {
  const steps = slots.steps as Step[];
  const history = slots.history as Row[];
  const newestFirst = [...history].reverse();
  const dots = slots.density === "dots";
  return (
    <section aria-label="Claim progress" className="space-y-5 rounded-2xl border border-line bg-card p-5">
      <h2 className="text-lg font-semibold">Where your claim is</h2>
      <Steps steps={steps} />
      {dots ? (
        newestFirst[0] && (
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted">Latest</p>
            <RowText r={newestFirst[0]} />
          </div>
        )
      ) : (
        <ol className="space-y-0" aria-label="History">
          {newestFirst.map((r, i) => (
            <li key={`${r.at}-${i}`} className="relative flex gap-3 pb-5 last:pb-0">
              {i < newestFirst.length - 1 && <span aria-hidden className="absolute left-[7px] top-4 h-full w-0.5 bg-line" />}
              <span aria-hidden className={cx("relative z-10 mt-1.5 h-4 w-4 shrink-0 rounded-full border-2", i === 0 ? "border-sea bg-sea" : "border-sea bg-card")} />
              <div>
                <RowText r={r} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
