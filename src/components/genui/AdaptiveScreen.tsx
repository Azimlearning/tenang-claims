/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { Check, ChevronDown, RotateCcw, WandSparkles } from "lucide-react";
import type { Line, Needs } from "../../core/types";
import type { Mood, ReportPins } from "../../genui/plan";
import type { PlanView } from "../../genui/source";
import { needsPhrase, type PinnedFact } from "../../genui/explain";
import { NEED_OPTIONS } from "../claimant/needs";
import Nyu from "../mascot/Nyu";
import { Button, cx } from "../ui/primitives";
import { contextFor } from "./context";
import { ensureFormBlock } from "./formBlock";
import GenuiRenderer from "./renderer";
import WhyLayout from "./WhyLayout";

// Holds the current PlanView for an adaptive screen and re-renders it through the normal renderer.
// The claimant can try other stated needs: GET /api/plan?needs=… returns a fresh plan for THEIR OWN screen
// (never saved, never someone else's). "Keep this" saves through PUT /api/me/needs. Pins never change here:
// they come back from the server, merged by resolvePlan, exactly as on first load.

const SHORT_LABEL: Record<keyof Needs, string> = { bigText: "Big text", oneStep: "One step at a time", pictures: "Pictures", hurry: "Quick version" };
const sameNeeds = (a: Needs, b: Needs) => a.bigText === b.bigText && a.oneStep === b.oneStep && a.pictures === b.pictures && a.hurry === b.hurry;
const needsParam = (n: Needs) => (Object.keys(SHORT_LABEL) as (keyof Needs)[]).filter((k) => n[k]).join(",");

type Phase = "idle" | "working" | "saving";

export default function AdaptiveScreen({
  screen,
  claimId,
  line,
  initial,
  needs,
  facts,
  reportPins,
  moodOverride,
  canAdapt,
}: {
  screen: "report" | "track";
  claimId?: string;
  /** Report screen only: which cover the form is for (D-29). Sent with every redesign so the form keeps its fields. */
  line?: Line;
  initial: PlanView;
  /** The saved needs of the person whose screen this is. */
  needs: Needs;
  facts: PinnedFact[];
  /** Report screen only: lets the client re-apply ensureFormBlock so the form is never missing. */
  reportPins?: ReportPins;
  moodOverride?: Mood;
  /** Only the signed-in claimant on their own screen may try other needs. */
  canAdapt: boolean;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [base, setBase] = useState(initial);
  const [view, setView] = useState(initial);
  const [viewNeeds, setViewNeeds] = useState(needs);
  const [draft, setDraft] = useState(needs);
  const [phase, setPhase] = useState<Phase>("idle");
  const [note, setNote] = useState<string | null>(null);

  // A server refresh (saved needs, mode switch) hands us a new initial plan: start again from it.
  if (base !== initial) {
    setBase(initial);
    setView(initial);
    setViewNeeds(needs);
    setDraft(needs);
  }

  const previewing = !sameNeeds(viewNeeds, needs);
  const busy = phase !== "idle";

  function toggle(key: keyof Needs) {
    setNote(null);
    setDraft((n) => {
      const next = { ...n, [key]: !n[key] };
      if (next[key] && key === "oneStep") next.hurry = false;
      if (next[key] && key === "hurry") next.oneStep = false;
      return next;
    });
  }

  async function redesign() {
    setPhase("working");
    setNote(null);
    const qs = new URLSearchParams({ screen, needs: needsParam(draft) });
    if (claimId) qs.set("claimId", claimId);
    if (screen === "report" && line) qs.set("line", line);
    try {
      const [res] = await Promise.all([
        fetch(`/api/plan?${qs.toString()}`, { cache: "no-store" }),
        new Promise((r) => setTimeout(r, reduce ? 0 : 900)), // long enough to see Tenang "think"
      ]);
      const data = (await res.json().catch(() => ({}))) as PlanView & { error?: string };
      if (!res.ok) {
        setNote(data.error ?? `Could not redesign (${res.status}).`);
        return;
      }
      const plan = screen === "report" && reportPins ? ensureFormBlock(data.plan, reportPins, draft) : data.plan;
      setView({ ...data, plan });
      setViewNeeds(draft);
      setNote(sameNeeds(draft, needs) ? "This is your saved layout." : "Preview only. Nothing is saved until you press Keep this.");
    } catch {
      setNote("Could not reach the server. Please try again.");
    } finally {
      setPhase("idle");
    }
  }

  async function keep() {
    setPhase("saving");
    try {
      const res = await fetch("/api/me/needs", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ needs: viewNeeds }) });
      if (!res.ok) {
        setNote("Could not save. Please try again.");
        return;
      }
      setNote("Saved. Your screens will look like this from now on.");
      router.refresh();
    } catch {
      setNote("Could not reach the server. Please try again.");
    } finally {
      setPhase("idle");
    }
  }

  function undo() {
    setView(initial);
    setViewNeeds(needs);
    setDraft(needs);
    setNote("Back to your saved layout.");
  }

  const asked = needsPhrase(draft);
  return (
    <div className="space-y-4">
      <div className="grid gap-3">
        {canAdapt && (
          <details className="group rounded-2xl border-2 border-sea/40 bg-card text-ink shadow-sm">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl px-4 py-3 font-semibold outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea [&::-webkit-details-marker]:hidden">
              <WandSparkles aria-hidden className="h-5 w-5 shrink-0 text-sea" />
              Adapt this screen
              <span className="hidden text-sm font-normal text-muted sm:inline">· try other needs and watch Tenang redesign it</span>
              <ChevronDown aria-hidden className="ml-auto h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-4 border-t border-line p-4">
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">What would help you right now?</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {NEED_OPTIONS.map((o) => (
                    <label key={o.key} className="block cursor-pointer">
                      <input type="checkbox" className="peer sr-only" checked={draft[o.key]} onChange={() => toggle(o.key)} disabled={busy} />
                      <span
                        title={o.hint}
                        className="flex h-full items-center gap-2 rounded-xl border-2 border-line bg-card px-3 py-2 text-sm font-medium transition peer-checked:border-sea peer-checked:bg-sea/10 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sea peer-disabled:opacity-60"
                      >
                        <span aria-hidden className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2", draft[o.key] ? "border-sea bg-sea text-white" : "border-muted")}>
                          {draft[o.key] && <Check size={14} strokeWidth={3} />}
                        </span>
                        {SHORT_LABEL[o.key]}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted">One step at a time and Quick version cannot both be on.</p>
              </fieldset>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={() => void redesign()} disabled={busy}>
                  <WandSparkles aria-hidden size={18} /> {phase === "working" ? "Redesigning…" : "Redesign for me"}
                </Button>
                {previewing && (
                  <>
                    <Button variant="secondary" onClick={() => void keep()} disabled={busy}>
                      <Check aria-hidden size={18} /> {phase === "saving" ? "Saving…" : "Keep this"}
                    </Button>
                    <Button variant="ghost" onClick={undo} disabled={busy}>
                      <RotateCcw aria-hidden size={16} /> Back to my saved layout
                    </Button>
                  </>
                )}
              </div>
              <p role="status" className="min-h-5 text-sm">
                {note ?? (asked ? `You are asking for ${asked}.` : "Nothing special asked for: you will get the standard layout.")}
              </p>
            </div>
          </details>
        )}

        <WhyLayout plan={view.plan} needs={viewNeeds} sourceLabel={view.sourceLabel} facts={facts} guard={view} />
      </div>

      {previewing && (
        <p className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-sea bg-sea/5 px-3 py-2 text-sm">
          <WandSparkles aria-hidden size={16} className="text-sea" />
          <span>
            <strong>Preview:</strong> the screen below is redesigned for {needsPhrase(viewNeeds) || "the standard layout"}. Not saved yet.
          </span>
        </p>
      )}

      <div className="relative" aria-busy={phase === "working"}>
        {phase === "working" && (
          <div role="status" className="absolute inset-0 z-20 flex items-start justify-center rounded-3xl bg-page/75 pt-16 backdrop-blur-sm">
            <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-2xl border border-line bg-card p-5 text-center shadow-lg">
              <Nyu mood="thinking" size={72} />
              <p className="font-semibold">Tenang is rearranging this screen for you…</p>
              <div aria-hidden className="w-full space-y-2">
                <div className="h-3 animate-pulse rounded-full bg-sea/30" />
                <div className="h-3 w-4/5 animate-pulse rounded-full bg-sea/20 [animation-delay:150ms]" />
                <div className="h-3 w-3/5 animate-pulse rounded-full bg-sea/10 [animation-delay:300ms]" />
              </div>
              <p className="text-xs text-muted">The facts stay locked. Only the layout changes.</p>
            </div>
          </div>
        )}
        <GenuiRenderer resolved={view} ctx={contextFor(viewNeeds, moodOverride)} animate />
      </div>
    </div>
  );
}
