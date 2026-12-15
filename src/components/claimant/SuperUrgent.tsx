/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-18
 * Human review: — — (pending)
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhoneCall, Siren } from "lucide-react";
import { URGENT_REASONS, URGENT_REASON_LABEL, type UrgentReason } from "../../core/types";
import { t } from "../../i18n/en";

// "Super urgent" (D-30): the claimant says this cannot wait. A fixed list of reasons, plus an optional short note.
// It raises the priority score (urgencyScore, A-12); an officer still decides everything.

export interface UrgentChoice {
  reason: UrgentReason;
  note: string;
}

const chip = (on: boolean) =>
  `rounded-xl border px-3 py-2 text-left font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea ${
    on ? "border-coral bg-coral/15 text-ink" : "border-line bg-card text-ink hover:bg-sand/40"
  }`;

function ReasonPicker({ value, onChange }: { value: UrgentChoice; onChange: (v: UrgentChoice) => void }) {
  return (
    <div className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="font-medium">What makes it urgent?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {URGENT_REASONS.map((r) => (
            <button key={r} type="button" aria-pressed={value.reason === r} onClick={() => onChange({ ...value, reason: r })} className={chip(value.reason === r)}>
              {URGENT_REASON_LABEL[r]}
            </button>
          ))}
        </div>
      </fieldset>
      {value.reason === "someone_hurt" && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border-2 border-coral bg-coral/10 p-3 font-semibold">
          <PhoneCall aria-hidden className="mt-0.5 shrink-0 text-coral" size={20} /> {t("urgent.callNow")}
        </p>
      )}
      <label className="block space-y-1">
        <span className="text-sm font-medium">Anything the officer should know? (optional)</span>
        <input
          value={value.note}
          maxLength={200}
          onChange={(e) => onChange({ ...value, note: e.target.value })}
          className="w-full rounded-xl border border-line bg-card px-3 py-2 text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
        />
      </label>
      <p className="text-sm text-muted">{t("urgent.what")}</p>
    </div>
  );
}

/** On the report form: an opt-in switch, sent with the claim. */
export default function SuperUrgentToggle({ value, onChange }: { value: UrgentChoice | null; onChange: (v: UrgentChoice | null) => void }) {
  return (
    <section aria-label="Super urgent" className={`mt-4 space-y-3 rounded-xl border p-4 ${value ? "border-coral bg-coral/5" : "border-line bg-card"}`}>
      <label className="flex cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) => onChange(e.target.checked ? { reason: "stranded", note: "" } : null)}
          className="h-5 w-5 accent-[var(--coral)]"
        />
        <Siren aria-hidden size={20} className="text-coral" /> This cannot wait: mark my claim super urgent
      </label>
      {value && <ReasonPicker value={value} onChange={onChange} />}
    </section>
  );
}

/** On the claimant's tracker: mark an open claim super urgent, or show that it already is. */
export function UrgentButton({ claimId, current }: { claimId: string; current: { reason: UrgentReason; note: string | null } | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<UrgentChoice>({ reason: "stranded", note: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (current) {
    return (
      <section aria-label="Super urgent" className="space-y-2 rounded-2xl border-2 border-coral bg-coral/10 p-4">
        <p className="flex items-center gap-2 font-semibold">
          <Siren aria-hidden size={20} className="text-coral" /> You marked this claim super urgent: {URGENT_REASON_LABEL[current.reason]}.
        </p>
        <p className="text-sm">It is at the top of the officers&apos; list.</p>
        {current.reason === "someone_hurt" && <p className="text-sm font-semibold">{t("urgent.callNow")}</p>}
      </section>
    );
  }

  async function send() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/urgent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: choice.reason, ...(choice.note.trim() ? { note: choice.note.trim() } : {}) }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not mark it urgent. Please try again.");
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <section aria-label="Super urgent" className="space-y-3 rounded-2xl border border-line bg-card p-4">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border-2 border-coral px-4 py-3 font-semibold text-ink hover:bg-coral/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
        >
          <Siren aria-hidden size={20} className="text-coral" /> This cannot wait: mark super urgent
        </button>
      ) : (
        <>
          <ReasonPicker value={choice} onChange={setChoice} />
          {error && <p role="alert" className="rounded-xl border border-coral bg-coral/10 p-3">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={send}
              className="rounded-xl bg-coral px-4 py-3 font-semibold text-ink hover:opacity-90 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea"
            >
              {busy ? "Sending…" : "Mark super urgent"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-line px-4 py-3 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">
              Cancel
            </button>
          </div>
        </>
      )}
    </section>
  );
}
