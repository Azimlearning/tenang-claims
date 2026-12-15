/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { TriangleExclamationPoint } from "lucide-react";
import { cx } from "../ui/primitives";
import PinLock from "./PinLock";
import type { BlockProps } from "./context";

// Rogue tow-truck warning. Title and body are pinned text (en.ts); the model only picks banner vs card.
// Density sets the size: guided = a big banner, express = a slim strip.
export default function TowWarning({ slots, ctx }: BlockProps) {
  const banner = slots.prominence === "banner";
  const roomy = ctx.density === "roomy";
  const dense = ctx.density === "dense";
  return (
    <aside
      role="note"
      aria-label="Tow truck warning"
      className={cx(
        "flex text-ink",
        banner ? "rounded-2xl border-l-8 border-coral bg-sand" : "rounded-2xl border border-coral bg-card shadow-sm",
        roomy ? "gap-4 rounded-3xl p-6 text-lg sm:p-8" : dense ? "gap-2 rounded-xl p-3 text-sm" : "gap-3 p-5",
      )}
    >
      <TriangleExclamationPoint aria-hidden className={cx("mt-1 shrink-0 text-coral", roomy ? "h-10 w-10" : dense ? "h-5 w-5" : "h-6 w-6")} />
      <div className="space-y-1">
        <p className={cx("font-bold", roomy && "text-xl sm:text-2xl")}>
          {String(slots.title)} <PinLock what="safety warning" />
        </p>
        <p>{String(slots.body)}</p>
      </div>
    </aside>
  );
}
