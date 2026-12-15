/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import {
  BookOpen, ChevronLeft, Footprints, HandHelping, House, Image, ImageOff, ListChecks, MapPin, Rows3, Siren, SkipForward, Type, UserRound, WandSparkles, Zap,
  type LucideProps,
} from "lucide-react";
import type { Needs } from "../../core/types";
import type { SituationPreview } from "../../genui/situation";
import { Button, cx } from "../ui/primitives";

// "Redesign for me" as a short quiz (J-17): one friendly question per screen, big tap targets, every question skippable.
// The questions are about NEEDS and the SITUATION right now, never age, education or income. Skipping keeps the current
// answer. Situation answers ("at the roadside") are for this one preview only and are never saved.

export interface QuizAnswers {
  needs: Needs;
  preview: SituationPreview[];
}

interface Option {
  label: string;
  hint?: string;
  icon: ComponentType<LucideProps>;
  /** Is this option the current answer? */
  on: (a: QuizAnswers) => boolean;
  apply: (a: QuizAnswers) => QuizAnswers;
}

interface Question {
  id: string;
  ask: string;
  why: string;
  options: Option[];
}

const setNeeds = (patch: Partial<Needs>) => (a: QuizAnswers): QuizAnswers => ({ ...a, needs: { ...a.needs, ...patch } });
const withPreview = (keep: (p: SituationPreview) => boolean, add: SituationPreview[]) => (a: QuizAnswers): QuizAnswers => ({
  ...a,
  preview: [...a.preview.filter(keep), ...add],
});
const isWhere = (p: SituationPreview) => p === "roadside" || p === "injured";

function questions(screen: "report" | "track"): Question[] {
  const qs: Question[] = [
    {
      id: "read",
      ask: "How do you like to read?",
      why: "Bigger text makes every card and button larger.",
      options: [
        { label: "Bigger text", icon: Type, on: (a) => a.needs.bigText, apply: setNeeds({ bigText: true }) },
        { label: "Normal text is fine", icon: Rows3, on: (a) => !a.needs.bigText, apply: setNeeds({ bigText: false }) },
      ],
    },
    {
      id: "pace",
      ask: "One question at a time, or everything on one page?",
      why: "Pick what feels easier right now. You can change it later.",
      options: [
        { label: "One at a time", hint: "With Nyu to keep you company", icon: Footprints, on: (a) => !!a.needs.oneStep, apply: setNeeds({ oneStep: true, hurry: false }) },
        { label: "Everything on one page", icon: ListChecks, on: (a) => !a.needs.oneStep && !a.needs.hurry, apply: setNeeds({ oneStep: false, hurry: false }) },
        { label: "The quick version", hint: "I'm in a hurry", icon: Zap, on: (a) => !!a.needs.hurry, apply: setNeeds({ hurry: true, oneStep: false }) },
      ],
    },
    {
      id: "pictures",
      ask: "Would pictures help?",
      why: "Pictures and icons sit next to the choices.",
      options: [
        { label: "Yes, show pictures", icon: Image, on: (a) => a.needs.pictures, apply: setNeeds({ pictures: true }) },
        { label: "No, thanks", icon: ImageOff, on: (a) => !a.needs.pictures, apply: setNeeds({ pictures: false }) },
      ],
    },
    {
      id: "words",
      ask: "Simple words, please?",
      why: "Short sentences and everyday words. Terms are explained.",
      options: [
        { label: "Yes, keep it simple", icon: BookOpen, on: (a) => !!a.needs.plainWords, apply: setNeeds({ plainWords: true }) },
        { label: "Normal wording is fine", icon: Rows3, on: (a) => !a.needs.plainWords, apply: setNeeds({ plainWords: false }) },
      ],
    },
    {
      id: "helping",
      ask: "Are you filling this in for someone else?",
      why: "If you are helping someone, the screen talks to you as the helper.",
      options: [
        { label: "Yes, I'm helping someone", icon: HandHelping, on: (a) => a.preview.includes("helping"), apply: withPreview((p) => p !== "helping", ["helping"]) },
        { label: "No, it's for me", icon: UserRound, on: (a) => !a.preview.includes("helping"), apply: withPreview((p) => p !== "helping", []) },
      ],
    },
  ];
  if (screen === "report") {
    qs.push({
      id: "where",
      ask: "Where are you right now?",
      why: "So the most useful thing comes first. This is only for this preview.",
      options: [
        { label: "At the roadside", icon: MapPin, on: (a) => a.preview.includes("roadside") && !a.preview.includes("injured"), apply: withPreview((p) => !isWhere(p), ["roadside"]) },
        { label: "At the roadside, and someone is hurt", icon: Siren, on: (a) => a.preview.includes("injured"), apply: withPreview((p) => !isWhere(p), ["injured"]) },
        { label: "Somewhere safe, like home", icon: House, on: (a) => !a.preview.some(isWhere), apply: withPreview((p) => !isWhere(p), []) },
      ],
    });
  }
  return qs;
}

export default function NeedsQuiz({
  screen,
  start,
  onDone,
  onCancel,
  busy,
}: {
  screen: "report" | "track";
  start: QuizAnswers;
  onDone: (a: QuizAnswers) => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  const qs = questions(screen);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>(start);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus(); // move focus to each new question (keyboard and screen-reader users)
  }, [step]);

  const q = qs[step];
  const last = step === qs.length - 1;

  function choose(o: Option) {
    const next = o.apply(answers);
    setAnswers(next);
    if (last) onDone(next);
    else setStep(step + 1);
  }

  function skip() {
    if (last) onDone(answers);
    else setStep(step + 1);
  }

  return (
    <section aria-label="A few quick questions" className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm font-semibold" aria-live="polite">
          Question {step + 1} of {qs.length}
        </p>
        <div role="progressbar" aria-label="Quiz progress" aria-valuemin={1} aria-valuemax={qs.length} aria-valuenow={step + 1} className="h-2 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-sea transition-all motion-reduce:transition-none" style={{ width: `${((step + 1) / qs.length) * 100}%` }} />
        </div>
      </div>
      <div className="space-y-1">
        <h3 ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">{q.ask}</h3>
        <p className="text-sm text-muted">{q.why}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {q.options.map((o) => {
          const Icon = o.icon;
          const on = o.on(answers);
          return (
            <button
              key={o.label}
              type="button"
              aria-pressed={on}
              disabled={busy}
              onClick={() => choose(o)}
              className={cx(
                "flex min-h-16 items-center gap-3 rounded-2xl border-2 bg-card px-4 py-3 text-left text-lg font-semibold text-ink transition outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea disabled:opacity-60",
                on ? "border-sea bg-sea/10" : "border-line hover:border-sea/60",
              )}
            >
              <Icon aria-hidden className="h-7 w-7 shrink-0 text-sea" />
              <span>
                {o.label}
                {o.hint && <span className="block text-sm font-normal text-muted">{o.hint}</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {step > 0 ? (
          <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={busy}>
            <ChevronLeft aria-hidden size={18} /> Back
          </Button>
        ) : (
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            <ChevronLeft aria-hidden size={18} /> Not now
          </Button>
        )}
        <Button variant="secondary" onClick={skip} disabled={busy}>
          <SkipForward aria-hidden size={18} /> Skip this question
        </Button>
        {!last && (
          <Button variant="ghost" onClick={() => onDone(answers)} disabled={busy}>
            <WandSparkles aria-hidden size={18} /> Show my screen now
          </Button>
        )}
      </div>
    </section>
  );
}
