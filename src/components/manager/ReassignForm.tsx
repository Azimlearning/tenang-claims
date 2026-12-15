"use client";
/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, cx, inputClass } from "../ui/primitives";

// Manager-only form. The API re-checks everything (role, reason, target, closed claim); any error text is shown as is.

export interface OfficerOption {
  id: string;
  name: string;
}

export function ReassignForm({ claimId, currentAssigneeId, officers }: { claimId: string; currentAssigneeId: string | null; officers: OfficerOption[] }) {
  const router = useRouter();
  const uid = useId();
  const options = officers.filter((o) => o.id !== currentAssigneeId);
  const [to, setTo] = useState(options[0]?.id ?? "");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/manager/reassign", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ claimId, toOfficerId: to, reason }),
      });
      if (!res.ok) {
        let msg = `Request failed (${res.status}).`;
        try {
          msg = ((await res.json()) as { error?: string }).error ?? msg;
        } catch {
          /* keep the generic text */
        }
        setError(msg);
        return;
      }
      setReason("");
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-xl border border-line bg-page p-3 text-sm">
      <div className="flex flex-wrap items-end gap-2">
        <label className="block space-y-1" htmlFor={`${uid}-to`}>
          <span className="block font-medium">Give to</span>
          <select id={`${uid}-to`} className={cx(inputClass, "w-auto min-w-44 text-sm")} value={to} onChange={(e) => setTo(e.target.value)} required>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-56 flex-1 space-y-1" htmlFor={`${uid}-why`}>
          <span className="block font-medium">Reason (required)</span>
          <input id={`${uid}-why`} className={cx(inputClass, "text-sm")} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} required />
        </label>
        <Button type="submit" variant="secondary" disabled={busy || !reason.trim() || !to}>
          {busy ? "Reassigning…" : "Reassign"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-coral/40 bg-red-50 px-3 py-2 text-red-800 dark:bg-red-950 dark:text-red-100">
          {error}
        </p>
      )}
    </form>
  );
}
