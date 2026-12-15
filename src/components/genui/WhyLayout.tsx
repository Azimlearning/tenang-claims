/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { ChevronDown, Lightbulb, Lock, ShieldBan, Sparkles } from "lucide-react";
import { COMPONENT_INFO, describeSlots, explainLayout, type PinnedFact, type PlanAudit } from "../../genui/explain";
import type { RenderPlan } from "../../genui/plan";
import type { Needs } from "../../core/types";
import { Badge, cx } from "../ui/primitives";

// "Why this layout?": a native <details> drawer (keyboard and screen-reader friendly with no script).
// It explains the persona choice in plain words, lists the cards in order, shows where the plan came from,
// lists what is locked by Tenang's rules, and (in rogue mode) what the guard blocked. Display only.

/** Plain words for a slot key a plan tried to set outside its schema. */
const KEY_WORDS: Record<string, string> = {
  ruleText: "rewrite the rule text",
  statusLabel: "change the status",
  steps: "change the claim steps",
  history: "change the claim history",
  holder: "change who holds the claim",
  dueAt: "change the due time",
  countdown: "change the countdown",
  overdue: "change whether it is overdue",
  done: "mark a deadline as done",
  footnote: "rewrite the footnote",
  estimate: "change the repair estimate",
  legal: "rewrite the legal text",
  rules: "rewrite the rules",
  title: "rewrite the warning",
  body: "rewrite the warning",
  phone: "change the phone number",
  text: "write Nyu's line directly",
  requiredFields: "change the required questions",
  angles: "change the photo list",
};

export interface GuardView {
  audit: PlanAudit;
  fallbackReason?: string | null;
}

/** The red list of what the guard stopped. Renders nothing when the plan behaved. */
export function GuardReport({ view, className }: { view: GuardView; className?: string }) {
  const { blocked, attempted } = view.audit;
  if (blocked.length === 0 && attempted.length === 0) return null;
  return (
    <section aria-label="Blocked by the guard" className={cx("space-y-2 rounded-xl border-2 border-coral bg-coral/10 p-3 text-ink", className)}>
      <h3 className="flex items-center gap-2 font-bold">
        <ShieldBan aria-hidden className="h-5 w-5 shrink-0 text-coral" /> Blocked by the guard
      </h3>
      <ul className="space-y-1.5 text-sm">
        {blocked.map((b) => (
          <li key={`b-${b.token}`} className="flex gap-2">
            <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-coral" />
            <span>
              <strong>Blocked:</strong> &lsquo;{b.shown}&rsquo; (not in this claim&apos;s facts)
            </span>
          </li>
        ))}
        {attempted.map((a, i) => (
          <li key={`a-${a.component}-${a.key}-${i}`} className="flex gap-2">
            <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-coral" />
            <span>
              <strong>Ignored:</strong> {a.component} tried to {KEY_WORDS[a.key] ?? `set “${a.key}”`}
              {a.value && <span className="text-muted"> (&ldquo;{a.value}&rdquo;)</span>}
            </span>
          </li>
        ))}
      </ul>
      {view.fallbackReason && <p className="text-sm font-medium">So Tenang threw that plan away and showed the safe preset layout instead.</p>}
    </section>
  );
}

export default function WhyLayout({
  plan,
  needs,
  sourceLabel,
  facts,
  guard,
  className,
}: {
  plan: RenderPlan;
  needs: Needs;
  sourceLabel: string;
  facts: PinnedFact[];
  guard: GuardView;
  className?: string;
}) {
  const { headline, reasons } = explainLayout(needs, plan);
  const flagged = guard.audit.blocked.length + guard.audit.attempted.length > 0;
  return (
    <details className={cx("group rounded-2xl border border-line bg-card text-ink shadow-sm", className)}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-2xl px-4 py-3 font-semibold outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea [&::-webkit-details-marker]:hidden">
        <Lightbulb aria-hidden className="h-5 w-5 shrink-0 text-amber" />
        Why this layout?
        <Badge tone="sea" className="font-medium">
          <Sparkles aria-hidden size={12} /> {sourceLabel}
        </Badge>
        {flagged && (
          <Badge tone="danger">
            <ShieldBan aria-hidden size={12} /> Guard stepped in
          </Badge>
        )}
        <ChevronDown aria-hidden className="ml-auto h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-5 border-t border-line p-4">
        <div className="space-y-2">
          <p className="text-lg font-semibold">{headline}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>

        <GuardReport view={guard} />

        <div className="space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted">On this screen, in order</h3>
          <ol className="space-y-1.5">
            {plan.blocks.map((b, i) => {
              const detail = describeSlots(b);
              return (
                <li key={`${b.component}-${i}`} className="flex gap-3 text-sm">
                  <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sea text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span>
                    <strong>{COMPONENT_INFO[b.component].label}</strong>
                    <span className="text-muted"> · {COMPONENT_INFO[b.component].purpose}</span>
                    {detail && <span className="block text-xs text-muted">Chosen: {detail}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="space-y-2">
          <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-muted">
            <Lock aria-hidden size={14} /> Locked by Tenang&apos;s rules, not the AI
          </h3>
          <p className="text-xs text-muted">The AI may move these cards around. It can never change these values.</p>
          <ul className="space-y-1.5">
            {facts.map((f, i) => (
              <li key={`${f.label}-${i}`} className="flex gap-2 text-sm">
                <Lock aria-hidden size={14} className="mt-0.5 shrink-0 text-sea" />
                <span>
                  <span className="font-semibold">{f.label}:</span> {f.value}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}
