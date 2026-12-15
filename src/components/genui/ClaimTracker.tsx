/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { Check } from "lucide-react";
import { fmtDateTime } from "../claimant/format";
import { cx } from "../ui/primitives";
import PinLock from "./PinLock";
import { headingClass, shell, type BlockProps } from "./context";

// Parcel-tracker feel. Steps, history and the status label are pinned (core/pins); the model only picks dots vs
// timeline. The person's density decides the size: guided = big dots, express = a slim progress strip.
interface Step { status: string; label: string; reached: boolean; current: boolean }
interface Row { from: string | null; to: string; who: string; reason: string | null; at: string }
type Size = "big" | "normal" | "small";

const DOT: Record<Size, string> = { big: "h-10 w-10", normal: "h-7 w-7", small: "h-5 w-5" };
const LINE_TOP: Record<Size, string> = { big: "top-[18px]", normal: "top-3", small: "top-2" };
const LABEL: Record<Size, string> = { big: "text-sm sm:text-base", normal: "text-xs sm:text-sm", small: "text-[11px]" };

function Steps({ steps, size }: { steps: Step[]; size: Size }) {
  return (
    <ol className="flex items-start" aria-label="Claim progress">
      {steps.map((s, i) => (
        <li key={s.status} aria-current={s.current ? "step" : undefined} className="relative flex flex-1 flex-col items-center gap-1 text-center">
          {i > 0 && <span aria-hidden className={cx("absolute left-[-50%] h-1 w-full", LINE_TOP[size], s.reached ? "bg-sea" : "bg-line")} />}
          <span
            className={cx(
              "relative z-10 flex items-center justify-center rounded-full border-2",
              DOT[size],
              s.current ? "border-sea bg-sea text-white ring-4 ring-sea/25" : s.reached ? "border-sea bg-sea text-white" : "border-line bg-card",
            )}
          >
            {s.reached && <Check aria-hidden size={size === "big" ? 20 : size === "small" ? 11 : 14} strokeWidth={3} />}
          </span>
          <span className={cx(LABEL[size], s.current ? "font-bold" : "text-muted")}>
            {s.label}
            <span className="sr-only">{s.current ? " (current)" : s.reached ? " (done)" : " (not yet)"}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function RowText({ r, big }: { r: Row; big: boolean }) {
  return (
    <>
      <p className={cx("font-semibold", big && "text-lg")}>{r.from ? `${r.from} → ${r.to}` : r.to}</p>
      <p className="text-sm text-muted">
        {r.who} · <time dateTime={r.at}>{fmtDateTime(r.at)}</time>
      </p>
      {r.reason && <p className="mt-1">{r.reason}</p>}
    </>
  );
}

export default function ClaimTracker({ slots, ctx }: BlockProps) {
  const steps = slots.steps as Step[];
  const history = slots.history as Row[];
  const statusLabel = typeof slots.statusLabel === "string" ? slots.statusLabel : null;
  const newestFirst = [...history].reverse();
  const dots = slots.density === "dots";
  const size: Size = ctx.density === "roomy" ? "big" : ctx.density === "dense" ? "small" : "normal";
  return (
    <section aria-label="Claim progress" className={shell(ctx, size === "small" ? "" : "space-y-5")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={headingClass(ctx)}>Where your claim is</h2>
        {statusLabel && (
          <p className={cx("inline-flex items-center gap-1.5 rounded-full bg-sea/10 font-semibold text-ink", size === "big" ? "px-4 py-1.5 text-lg" : "px-3 py-1 text-sm")}>
            <span className="sr-only">Status: </span>
            {statusLabel} <PinLock what="claim status" />
          </p>
        )}
      </div>
      <Steps steps={steps} size={size} />
      {dots ? (
        newestFirst[0] && (
          <div className={cx(size === "small" && "text-sm")}>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Latest</p>
            <RowText r={newestFirst[0]} big={false} />
          </div>
        )
      ) : (
        <ol className="space-y-0" aria-label="History">
          {newestFirst.map((r, i) => (
            <li key={`${r.at}-${i}`} className={cx("relative flex gap-3 last:pb-0", size === "big" ? "pb-7" : "pb-5")}>
              {i < newestFirst.length - 1 && <span aria-hidden className="absolute left-[7px] top-4 h-full w-0.5 bg-line" />}
              <span aria-hidden className={cx("relative z-10 mt-1.5 h-4 w-4 shrink-0 rounded-full border-2", i === 0 ? "border-sea bg-sea" : "border-sea bg-card")} />
              <div>
                <RowText r={r} big={size === "big"} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
