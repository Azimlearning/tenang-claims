/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, Moon, Sun } from "lucide-react";
import { Button } from "../ui/primitives";
import { THEME_COOKIE, THEME_MAX_AGE } from "./theme";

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

/** Sun/moon switch. Flips the class on <html> at once and remembers the choice in a cookie (1 year). */
export function ThemeToggle({ initialDark }: { initialDark: boolean }) {
  const [dark, setDark] = useState(initialDark);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    document.cookie = `${THEME_COOKIE}=${next ? "dark" : "light"}; Path=/; Max-Age=${THEME_MAX_AGE}; SameSite=Lax`;
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-card text-ink hover:bg-sand/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea"
    >
      {dark ? <Sun aria-hidden size={18} /> : <Moon aria-hidden size={18} />}
    </button>
  );
}

// Plain words for the demo switch (staff only). Values stay the API's mode names.
const MODE_LABEL: Record<string, string> = {
  live: "AI designs live",
  replay: "AI, recorded earlier",
  preset: "Fixed (no AI)",
  rogue: "Rogue AI test (guard demo)",
};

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
      <span>Screen layouts</span>
      <select
        value={value}
        onChange={(e) => change(e.target.value)}
        className="rounded-lg border border-line bg-card px-2 py-1 text-xs text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
      >
        {MODES.map((m) => (
          <option key={m} value={m}>
            {MODE_LABEL[m] ?? m}
          </option>
        ))}
      </select>
      {error && <span role="alert" className="text-ink">could not save</span>}
    </label>
  );
}
