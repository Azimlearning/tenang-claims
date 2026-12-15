/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { Hourglass } from "lucide-react";
import { fmtDateTime } from "../claimant/format";
import { cx } from "../ui/primitives";
import PinLock from "./PinLock";
import type { BlockProps } from "./context";

// "Waiting on: …" with the due time. Label and due time are pinned; the model picks size and emphasis.
// Express users get a slim chip; guided users get a big banner; standard a normal card.
interface Holder { kind: "officer" | "you" | "nobody"; label: string }

export default function HolderBadge({ slots, ctx }: BlockProps) {
  const holder = slots.holder as Holder;
  const dueAt = slots.dueAt as string | null;
  const roomy = ctx.density === "roomy";
  const dense = ctx.density === "dense";
  const large = slots.size === "large" || roomy;
  const strong = slots.emphasis === "strong";
  const filled = holder.kind !== "you" && strong;
  const tone = holder.kind === "you" ? "border-sea bg-sand text-ink" : filled ? "border-sea bg-sea text-white" : "border-line bg-card text-ink";

  if (dense) {
    return (
      <section aria-label="Who holds your claim" className={cx("inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full border-2 px-3 py-1.5 text-sm", tone)}>
        <Hourglass aria-hidden size={14} className="shrink-0" />
        <span className="font-bold">{holder.label}</span>
        <PinLock what="who holds your claim" tone={filled ? "inverse" : "default"} />
        {dueAt && <span>· reply by {fmtDateTime(dueAt)}</span>}
      </section>
    );
  }
  return (
    <section
      aria-label="Who holds your claim"
      className={cx("flex items-start border-2", roomy ? "gap-4 rounded-3xl p-6 shadow-md sm:p-8" : "gap-3 rounded-2xl p-5", tone)}
    >
      <Hourglass aria-hidden className={cx("mt-1 shrink-0", roomy ? "h-12 w-12" : large ? "h-8 w-8" : "h-6 w-6")} />
      <div className="space-y-1">
        <p className={cx("font-bold", roomy ? "text-3xl sm:text-4xl" : large ? "text-2xl sm:text-3xl" : "text-lg")}>
          {holder.label} <PinLock what="who holds your claim" tone={filled ? "inverse" : "default"} />
        </p>
        {dueAt && <p className={large ? "text-lg" : "text-sm"}>Please reply by {fmtDateTime(dueAt)}</p>}
      </div>
    </section>
  );
}
