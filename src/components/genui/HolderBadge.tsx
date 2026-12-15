/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { Hourglass } from "lucide-react";
import { fmtDateTime } from "../claimant/format";
import { cx } from "../ui/primitives";
import type { BlockProps } from "./context";

// "Waiting on: …" with the due time. Label and due time are pinned; the model picks size and emphasis.
interface Holder { kind: "officer" | "you" | "nobody"; label: string }

export default function HolderBadge({ slots }: BlockProps) {
  const holder = slots.holder as Holder;
  const dueAt = slots.dueAt as string | null;
  const large = slots.size === "large";
  const strong = slots.emphasis === "strong";
  const tone =
    holder.kind === "you" ? "border-sea bg-sand text-ink" : strong ? "border-sea bg-sea text-white" : "border-line bg-card text-ink";
  return (
    <section aria-label="Who holds your claim" className={cx("flex items-start gap-3 rounded-2xl border-2 p-5", tone)}>
      <Hourglass aria-hidden className={cx("mt-1 shrink-0", large ? "h-8 w-8" : "h-6 w-6")} />
      <div className="space-y-1">
        <p className={cx("font-bold", large ? "text-2xl sm:text-3xl" : "text-lg")}>{holder.label}</p>
        {dueAt && <p className={large ? "text-lg" : "text-sm"}>Please reply by {fmtDateTime(dueAt)}</p>}
      </div>
    </section>
  );
}
