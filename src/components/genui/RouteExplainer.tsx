/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { Route } from "lucide-react";
import type { BlockProps } from "./context";

// Own insurer (knock-for-knock) vs the other driver's insurer. Deadlines and legal lines are pinned.
// ASSUMED: the two plain-language lines below are illustrative copy; move them into i18n/en.ts if the team keeps them.
export default function RouteExplainer({ slots }: BlockProps) {
  const rules = (slots.rules as string[]) ?? [];
  const legal = (slots.legal as string[] | undefined) ?? [];
  const detailed = slots.depth === "detailed";
  return (
    <section aria-label="Which route will my claim take?" className="space-y-3 rounded-2xl border border-line bg-card p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Route aria-hidden className="h-5 w-5 text-sea" /> Which route will my claim take?
      </h2>
      {detailed && (
        <ul className="list-disc space-y-1 pl-5">
          <li>Own insurer (knock-for-knock): you claim from your own insurer, whoever was at fault.</li>
          <li>Other driver&apos;s insurer: you claim from the other driver&apos;s insurer.</li>
        </ul>
      )}
      <ul className="list-disc space-y-1 pl-5">
        {rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      {detailed && <p>Your claims officer will confirm which route applies to you.</p>}
      {legal.map((l) => (
        <p key={l} className="text-sm text-muted">{l}</p>
      ))}
    </section>
  );
}
