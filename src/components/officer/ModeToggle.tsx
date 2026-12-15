"use client";
/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../ui/primitives";

// Switches the GenUI mode cookie so the "rogue AI" fixture can be shown live (PUT /api/genui-mode).

export function ModeToggle({ mode }: { mode: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function set(next: "preset" | "rogue") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/genui-mode", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: next }) });
      if (!res.ok) setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Request failed (${res.status}).`);
      else router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm">
        Plan mode: <strong>{mode}</strong>
      </span>
      {mode === "rogue" ? (
        <Button variant="secondary" disabled={busy} onClick={() => void set("preset")}>
          Back to preset
        </Button>
      ) : (
        <Button variant="danger" disabled={busy} onClick={() => void set("rogue")}>
          Make the AI go rogue
        </Button>
      )}
      {mode !== "rogue" && mode !== "preset" && (
        <Button variant="ghost" disabled={busy} onClick={() => void set("preset")}>
          Use preset
        </Button>
      )}
      {error && <span role="alert" className="text-sm text-red-800 dark:text-red-200">{error}</span>}
    </div>
  );
}
