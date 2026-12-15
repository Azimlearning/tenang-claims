/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { TriangleExclamationPoint } from "lucide-react";
import type { BlockProps } from "./context";

// Rogue tow-truck warning. Title and body are pinned text (en.ts); the model only picks banner vs card.
export default function TowWarning({ slots }: BlockProps) {
  const banner = slots.prominence === "banner";
  return (
    <aside
      role="note"
      aria-label="Tow truck warning"
      className={
        banner
          ? "flex gap-3 rounded-2xl border-l-8 border-coral bg-sand p-4 text-ink"
          : "flex gap-3 rounded-2xl border border-coral bg-card p-5 text-ink shadow-sm"
      }
    >
      <TriangleExclamationPoint aria-hidden className="mt-1 h-6 w-6 shrink-0 text-coral" />
      <div className="space-y-1">
        <p className="font-bold">{String(slots.title)}</p>
        <p>{String(slots.body)}</p>
      </div>
    </aside>
  );
}
