/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { Route } from "lucide-react";
import { cx } from "../ui/primitives";
import PinLock from "./PinLock";
import { headingClass, shell, type BlockProps } from "./context";

// Own insurer (knock-for-knock) vs the other driver's insurer. Deadlines and legal lines are pinned.
// ASSUMED: the two plain-language lines below are illustrative copy; move them into i18n/en.ts if the team keeps them.
export default function RouteExplainer({ slots, ctx }: BlockProps) {
  const rules = (slots.rules as string[]) ?? [];
  const legal = (slots.legal as string[] | undefined) ?? [];
  const detailed = slots.depth === "detailed";
  const plain = ctx.plain === true;
  const roomy = ctx.density === "roomy";
  return (
    <section aria-label="Which route will my claim take?" className={shell(ctx)}>
      <h2 className={cx("flex items-center gap-2", headingClass(ctx))}>
        <Route aria-hidden className={cx("shrink-0 text-sea", roomy ? "h-8 w-8" : "h-5 w-5")} /> Which route will my claim take?
      </h2>
      {plain ? (
        <ul className="list-disc space-y-1 pl-5">
          <li>Way one: you ask your own insurance company, even if the crash was not your fault. This is called knock-for-knock.</li>
          <li>Way two: you ask the other driver&apos;s insurance company to pay.</li>
        </ul>
      ) : detailed && (
        <ul className="list-disc space-y-1 pl-5">
          <li>Own insurer (knock-for-knock): you claim from your own insurer, whoever was at fault.</li>
          <li>Other driver&apos;s insurer: you claim from the other driver&apos;s insurer.</li>
        </ul>
      )}
      {rules.length > 0 && (
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
            The rules, the same for everyone <PinLock what="deadline rules" />
          </p>
          <ul className="list-disc space-y-1 pl-5">
            {rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      {(detailed || plain) && <p>{plain ? "Your claims officer tells you which way is yours." : "Your claims officer will confirm which route applies to you."}</p>}
      {legal.map((l) => (
        <p key={l} className="text-sm text-muted">
          {l} <PinLock what="legal text" />
        </p>
      ))}
    </section>
  );
}
