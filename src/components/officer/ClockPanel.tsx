"use client";
/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../ui/primitives";

// Demo fast-forward: moves the store clock so waiting times and deadlines can be shown without waiting.

const STEPS: { label: string; body: { addHours: number } | { reset: true } }[] = [
  { label: "+1 h", body: { addHours: 1 } },
  { label: "+6 h", body: { addHours: 6 } },
  { label: "+1 day", body: { addHours: 24 } },
  { label: "Reset", body: { reset: true } },
];

export function ClockPanel({ nowLabel, offsetLabel }: { nowLabel: string; offsetLabel: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go(body: object) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/demo/clock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Request failed (${res.status}).`);
      else router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm">
        Store clock: <strong>{nowLabel}</strong> <span className="text-muted">(offset {offsetLabel})</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {STEPS.map((s) => (
          <Button key={s.label} variant={s.label === "Reset" ? "secondary" : "primary"} disabled={busy} onClick={() => void go(s.body)}>
            {s.label}
          </Button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-red-800 dark:text-red-200">{error}</p>}
    </div>
  );
}
