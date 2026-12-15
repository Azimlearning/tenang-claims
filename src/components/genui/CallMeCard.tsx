/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { Phone } from "lucide-react";
import type { BlockProps } from "./context";

// "Prefer a call?" The number is synthetic (docs/BRIEF.md §6). The model may only show or hide the card.
export default function CallMeCard({ slots }: BlockProps) {
  if (slots.show === false) return null;
  const phone = String(slots.phone);
  return (
    <section aria-label="Prefer a call?" className="flex items-center gap-3 rounded-2xl border border-line bg-card p-5">
      <Phone aria-hidden className="h-6 w-6 shrink-0 text-sea" />
      <div>
        <p className="font-semibold">Prefer a call?</p>
        <p>
          Call <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-bold text-sea underline underline-offset-4">{phone}</a>
          <span className="text-muted"> (demo number)</span>
        </p>
      </div>
    </section>
  );
}
