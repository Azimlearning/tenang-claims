/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { ArrowDown, MessageCircleQuestion, Phone, Siren } from "lucide-react";
import type { PriorityActionPin } from "../../genui/plan";
import { cx } from "../ui/primitives";
import PinLock from "./PinLock";
import type { BlockProps } from "./context";

// "Do this first": the one action that matters most right now. WHICH action, its words, its link and whether it is
// urgent are all chosen by code from the situation (priorityActionFor in genui/plan.ts); the model may only place
// and size this card. The real action buttons stay outside the plan (the page renders them); this card links there.

const ICON = { emergency: Siren, policeReport: ArrowDown, reply: MessageCircleQuestion } as const;

export default function PriorityAction({ slots, ctx }: BlockProps) {
  const a = slots.action as PriorityActionPin | undefined;
  if (!a) return null;
  const Icon = ICON[a.kind];
  const large = slots.size === "large" || ctx.density === "roomy";
  const tel = a.href.startsWith("tel:");
  return (
    <section
      aria-label="Do this first"
      data-pinned
      className={cx(
        "flex flex-col gap-3 rounded-2xl border-2 p-4 text-ink shadow-md sm:flex-row sm:items-center",
        a.urgent ? "border-coral border-l-8 bg-coral/10" : "border-sea bg-sea/10",
        large && "p-6",
      )}
    >
      <Icon aria-hidden className={cx("shrink-0", a.urgent ? "text-coral" : "text-sea", large ? "h-12 w-12" : "h-8 w-8")} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Do this first</p>
        <p className={cx("font-bold", large ? "text-2xl" : "text-lg")}>
          {a.title} <PinLock what="priority action" />
        </p>
        <p>{a.body}</p>
        {a.countdown && <p className={cx("font-bold tabular-nums", large ? "text-3xl" : "text-xl")}>{a.countdown}</p>}
      </div>
      <a
        href={a.href}
        className={cx(
          "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 font-bold outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
          a.urgent ? "bg-coral text-ink focus-visible:outline-ink" : "bg-sea text-white focus-visible:outline-sea", // ink on coral keeps contrast
          large && "px-6 py-4 text-lg",
        )}
      >
        {tel && <Phone aria-hidden size={20} />} {a.cta}
      </a>
    </section>
  );
}
