/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { Phone } from "lucide-react";
import { cx } from "../ui/primitives";
import PinLock from "./PinLock";
import { headingClass, shell, type BlockProps } from "./context";

// "Prefer a call?" The number is synthetic (docs/BRIEF.md §6). The model may only show or hide the card.
export default function CallMeCard({ slots, ctx }: BlockProps) {
  if (slots.show === false) return null;
  const phone = String(slots.phone);
  const roomy = ctx.density === "roomy";
  return (
    <section aria-label="Prefer a call?" className={shell(ctx)}>
      <div className="flex items-center gap-3">
        <Phone aria-hidden className={cx("shrink-0 text-sea", roomy ? "h-10 w-10" : ctx.density === "dense" ? "h-5 w-5" : "h-6 w-6")} />
        <div>
          <p className={headingClass(ctx)}>Prefer a call?</p>
          <p>
            Call <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-bold text-sea underline underline-offset-4">{phone}</a>{" "}
            <PinLock what="phone number" />
            <span className="text-muted"> (demo number)</span>
          </p>
        </div>
      </div>
    </section>
  );
}
