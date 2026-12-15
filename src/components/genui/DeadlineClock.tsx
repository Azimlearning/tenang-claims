/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { CircleCheck, Clock } from "lucide-react";
import { fmtDateTime } from "../claimant/format";
import { cx } from "../ui/primitives";
import type { BlockProps } from "./context";

// Rule text + countdown + footnote. All pinned (core/deadlines via pins); the model picks tone and size.
// Overdue is coral: border, tint and icon carry the colour, text stays ink so contrast holds.
export default function DeadlineClock({ slots }: BlockProps) {
  const ruleText = String(slots.ruleText);
  const countdown = slots.countdown as string | null;
  const dueAt = slots.dueAt as string | null;
  const overdue = slots.overdue === true;
  const done = slots.done === true;
  const large = slots.size === "large";
  const urgent = slots.tone === "urgent";
  const Icon = done ? CircleCheck : Clock;
  return (
    <section
      aria-label="Deadline"
      className={cx(
        "space-y-2 rounded-2xl border bg-card p-5",
        overdue ? "border-coral border-l-8 bg-coral/10" : done ? "border-line" : urgent ? "border-sea border-2" : "border-line",
      )}
    >
      <div className="flex items-start gap-3">
        <Icon aria-hidden className={cx("mt-1 shrink-0", large ? "h-8 w-8" : "h-6 w-6", overdue ? "text-coral" : done ? "text-success" : "text-sea")} />
        <div className="space-y-1">
          <p className={cx("font-semibold", large && "text-xl")}>{ruleText}</p>
          {done ? (
            <p className="font-bold">Done. Thank you.</p>
          ) : countdown ? (
            <p className={cx("font-bold", large ? "text-3xl" : "text-xl")}>{countdown}</p>
          ) : null}
          {dueAt && !done && <p className="text-sm text-muted">Due {fmtDateTime(dueAt)}</p>}
        </div>
      </div>
      <p className="text-sm text-muted">{String(slots.footnote)}</p>
    </section>
  );
}
