/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { cx } from "../ui/primitives";
import Nyu from "../mascot/Nyu";
import type { Mood } from "../../genui/plan";
import type { BlockProps } from "./context";

// Nyu + speech bubble. The line was checked by numberGuard before it got here; the mood is the model's pick
// unless the page overrides it (approved → celebrate). Size follows the persona: guided = big companion,
// express = small avatar in the corner, standard = in between.
export default function BuddyTip({ slots, ctx }: BlockProps) {
  const text = typeof slots.text === "string" ? slots.text : null;
  if (!text) return null;
  const mood = (ctx.moodOverride ?? slots.mood ?? "calm") as Mood;
  if (ctx.buddy === "corner") {
    return (
      <div className="flex items-center justify-end gap-2">
        <p className="rounded-2xl rounded-br-sm bg-sand px-3 py-1.5 text-sm text-ink">
          <span className="sr-only">Nyu says: </span>
          {text}
        </p>
        <Nyu mood={mood} size={40} className="shrink-0" />
      </div>
    );
  }
  const large = ctx.buddy === "large";
  return (
    <div className={cx("flex items-end", large ? "gap-4" : "gap-3")}>
      <Nyu mood={mood} size={large ? 150 : 80} className="shrink-0" />
      <p
        className={cx(
          "relative rounded-bl-sm bg-sand text-ink shadow-sm",
          large ? "rounded-3xl p-6 text-xl font-medium leading-relaxed sm:text-2xl" : "rounded-2xl p-4",
        )}
      >
        <span className="sr-only">Nyu says: </span>
        {text}
      </p>
    </div>
  );
}
