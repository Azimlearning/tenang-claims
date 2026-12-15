/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MessageCircleQuestionMark, Send } from "lucide-react";
import Nyu from "../mascot/Nyu";
import { Button, Card, cx } from "../ui/primitives";

// The claimant action area. It is rendered by the page OUTSIDE the generated plan, so a plan can never remove it.
//   info_requested → the officer's question + an answer box   (POST /transition → in_review)
//   police report not filed → a tick box                       (POST /police-report)
//   approved / rejected → Nyu celebrates (confetti once) or says sorry

export interface ActionsProps {
  claimId: string;
  status: "submitted" | "in_review" | "info_requested" | "approved" | "rejected";
  openQuestion: string | null;
  officerName: string | null;
  policeReportFiled: boolean;
  closingReason: string | null;
  /** The plan already shows Nyu; do not add a second one. */
  planHasBuddy: boolean;
}

async function post(url: string, body: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) return null;
    return (await res.json().catch(() => ({}))).error ?? "Something went wrong. Please try again.";
  } catch {
    return "We could not reach the server. Please try again.";
  }
}

function Confetti({ claimId }: { claimId: string }) {
  useEffect(() => {
    const key = `tenang-confetti-${claimId}`;
    if (sessionStorage.getItem(key)) return; // once per claim per tab
    sessionStorage.setItem(key, "1");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void import("canvas-confetti").then(({ default: confetti }) => {
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.4 }, colors: ["#0F766E", "#F5E6C8", "#16A34A", "#E85D4A"] });
    });
  }, [claimId]);
  return null;
}

export default function ClaimantActions(p: ActionsProps) {
  const router = useRouter();
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticked, setTicked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<string | null>) {
    setBusy(true);
    setError(null);
    const err = await fn();
    setBusy(false);
    if (err) {
      setError(err);
      setTicked(false);
    } else {
      setAnswer("");
      router.refresh();
    }
  }

  const closed = p.status === "approved" || p.status === "rejected";
  const showPolice = !p.policeReportFiled && !closed;
  const asking = p.status === "info_requested" && p.openQuestion;
  if (!closed && !showPolice && !asking) return null;

  return (
    <section aria-label="What you can do now" className="space-y-4">
      {closed && (
        <Card className={cx("flex items-center gap-4", p.status === "approved" ? "border-success" : "border-line")}>
          {p.status === "approved" && <Confetti claimId={p.claimId} />}
          {!p.planHasBuddy && <Nyu mood={p.status === "approved" ? "celebrate" : "sorry"} size={88} className="shrink-0" />}
          <div className="space-y-1">
            <h2 className="text-xl font-bold">{p.status === "approved" ? "Good news: your claim was approved." : "We are sorry: your claim was not approved."}</h2>
            {p.closingReason && <p>{p.officerName ? `${p.officerName} says: ` : "Reason: "}{p.closingReason}</p>}
          </div>
        </Card>
      )}

      {asking && (
        <Card className="space-y-3 border-sea border-2">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <MessageCircleQuestionMark aria-hidden className="h-6 w-6 text-sea" />
            {p.officerName ?? "Your officer"} needs a little more information
          </h2>
          <blockquote className="rounded-xl bg-sand p-4 text-ink">{p.openQuestion}</blockquote>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!answer.trim()) return setError("Please type your answer first.");
              void run(() => post(`/api/claims/${p.claimId}/transition`, { to: "in_review", reason: answer.trim() }));
            }}
            className="space-y-3"
          >
            <label className="block space-y-1">
              <span className="block font-medium">Your answer</span>
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={4}
                maxLength={2000}
                aria-invalid={error ? true : undefined}
                className="w-full rounded-xl border border-line bg-card px-3 py-2 text-ink focus:outline focus:outline-2 focus:outline-sea"
              />
            </label>
            <Button type="submit" disabled={busy}><Send aria-hidden size={18} /> {busy ? "Sending…" : "Send my answer"}</Button>
          </form>
        </Card>
      )}

      {showPolice && (
        <Card>
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={ticked}
              disabled={busy}
              onChange={() => {
                setTicked(true);
                void run(() => post(`/api/claims/${p.claimId}/police-report`, { filed: true }));
              }}
              className="h-6 w-6 accent-[#0f766e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
            />
            <span className="font-medium">I&apos;ve made my police report</span>
          </label>
        </Card>
      )}

      {error && <p role="alert" className="rounded-xl border border-coral bg-coral/10 p-3 font-medium">{error}</p>}
    </section>
  );
}
