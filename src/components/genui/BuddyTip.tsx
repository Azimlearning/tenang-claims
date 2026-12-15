/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { cx } from "../ui/primitives";
import Nyu from "../mascot/Nyu";
import type { Mood } from "../../genui/plan";
import type { BlockProps } from "./context";

// Nyu + speech bubble. The line was checked by numberGuard before it got here; the mood is the model's pick
// unless the page overrides it (approved → celebrate).
export default function BuddyTip({ slots, ctx }: BlockProps) {
  const text = typeof slots.text === "string" ? slots.text : null;
  if (!text) return null;
  const mood = (ctx.moodOverride ?? slots.mood ?? "calm") as Mood;
  if (ctx.buddy === "corner") {
    return (
      <div className="flex items-center justify-end gap-2">
        <p className="rounded-2xl rounded-br-sm bg-sand px-3 py-1.5 text-sm text-ink">{text}</p>
        <Nyu mood={mood} size={44} />
      </div>
    );
  }
  const large = ctx.buddy === "large";
  return (
    <div className="flex items-end gap-3">
      <Nyu mood={mood} size={large ? 128 : 80} className="shrink-0" />
      <p className={cx("relative rounded-2xl rounded-bl-sm bg-sand p-4 text-ink shadow-sm", large && "text-xl")}>
        <span className="sr-only">Nyu says: </span>
        {text}
      </p>
    </div>
  );
}
