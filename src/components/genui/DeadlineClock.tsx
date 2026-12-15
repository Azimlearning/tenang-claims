/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { CircleCheck, Clock } from "lucide-react";
import { fmtDateTime } from "../claimant/format";
import { cx } from "../ui/primitives";
import PinLock from "./PinLock";
import { shell, type BlockProps } from "./context";

// Rule text + countdown + footnote. All pinned (core/deadlines via pins); the model picks tone and size.
// Overdue is coral: border, tint and icon carry the colour, text stays ink so contrast holds.
export default function DeadlineClock({ slots, ctx }: BlockProps) {
  const ruleText = String(slots.ruleText);
  const countdown = slots.countdown as string | null;
  const dueAt = slots.dueAt as string | null;
  const overdue = slots.overdue === true;
  const done = slots.done === true;
  const dense = ctx.density === "dense";
  const large = slots.size === "large" || ctx.density === "roomy";
  const urgent = slots.tone === "urgent";
  const Icon = done ? CircleCheck : Clock;
  return (
    <section
      aria-label="Deadline"
      data-pinned
      className={shell(
        ctx,
        overdue ? "border-l-8" : urgent && !done ? "border-2" : "",
        overdue ? { bg: "bg-coral/10", border: "border-coral" } : urgent && !done ? { border: "border-sea" } : undefined,
      )}
    >
      <div className={cx("flex items-start", dense ? "gap-2" : "gap-3")}>
        <Icon aria-hidden className={cx("mt-1 shrink-0", large ? "h-10 w-10" : dense ? "h-5 w-5" : "h-6 w-6", overdue ? "text-coral" : done ? "text-success" : "text-sea")} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className={cx("font-semibold", large && "text-xl sm:text-2xl", dense && "text-sm")}>
            {ruleText} <PinLock what="deadline rule" />
          </p>
          {done ? (
            <p className="font-bold">Done. Thank you.</p>
          ) : countdown ? (
            <p className={cx("font-bold tabular-nums", large ? "text-4xl sm:text-5xl" : dense ? "text-lg" : "text-2xl")}>{countdown}</p>
          ) : null}
          {dueAt && !done && <p className="text-sm text-muted">Due {fmtDateTime(dueAt)}</p>}
        </div>
      </div>
      {!dense && <p className="text-sm text-muted">{String(slots.footnote)}</p>}
    </section>
  );
}
