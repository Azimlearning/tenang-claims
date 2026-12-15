/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "../ui/primitives";

// Client bits of the header: sign out, and the small dev toggle for the GenUI mode (preset | replay | live | rogue).

const MODES = ["preset", "replay", "live", "rogue"] as const;

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    await fetch("/api/session", { method: "DELETE" });
    router.push("/");
    router.refresh();
  }
  return (
    <Button variant="secondary" className="px-3 py-1.5 text-sm" onClick={signOut} disabled={busy}>
      <LogOut aria-hidden size={16} /> Sign out
    </Button>
  );
}

export function GenuiModeToggle({ mode }: { mode: string }) {
  const router = useRouter();
  const [value, setValue] = useState(mode);
  const [error, setError] = useState(false);
  async function change(next: string) {
    setValue(next);
    const res = await fetch("/api/genui-mode", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: next }),
    });
    setError(!res.ok);
    router.refresh();
  }
  return (
    <label className="flex items-center gap-1.5 text-xs text-muted">
      <span>GenUI mode</span>
      <select
        value={value}
        onChange={(e) => change(e.target.value)}
        className="rounded-lg border border-line bg-card px-2 py-1 text-xs text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
      >
        {MODES.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      {error && <span role="alert" className="text-ink">could not save</span>}
    </label>
  );
}
