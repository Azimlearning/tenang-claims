/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { Lock } from "lucide-react";
import { cx } from "../ui/primitives";

// A small lock next to a pinned value (status, deadline, money, legal text). It quietly says
// "the AI arranged this card, but this value comes from Tenang's rules". Hover or focus shows the tooltip.
// tone="inverse" is for a lock sitting on a filled sea-coloured badge.
export const PIN_TIP = "Set by Tenang's rules, not the AI";

export default function PinLock({ what, className, tone = "default" }: { what?: string; className?: string; tone?: "default" | "inverse" }) {
  const label = what ? `Locked: ${what}. ${PIN_TIP}.` : `Locked. ${PIN_TIP}.`;
  return (
    <span className={cx("group/lock relative inline-flex align-middle", className)}>
      <span
        role="img"
        aria-label={label}
        title={PIN_TIP}
        tabIndex={0}
        className={cx(
          "inline-flex h-5 w-5 items-center justify-center rounded-full outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1",
          tone === "inverse" ? "bg-white/25 text-white focus-visible:outline-white" : "bg-ink/10 text-ink focus-visible:outline-sea",
        )}
      >
        <Lock aria-hidden size={11} strokeWidth={2.5} />
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 hidden w-max max-w-56 -translate-x-1/2 rounded-lg bg-ink px-2 py-1 text-xs font-medium normal-case tracking-normal text-page shadow-lg group-hover/lock:block group-focus-within/lock:block"
      >
        {PIN_TIP}
      </span>
    </span>
  );
}
