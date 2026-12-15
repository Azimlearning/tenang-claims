/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, UserRound } from "lucide-react";
import { Badge, cx } from "../ui/primitives";

// Demo sign-in (D-11): one card per seeded user. A click POSTs /api/session, then goes to the right home.

export interface PickerUser {
  id: string;
  name: string;
  role: "claimant" | "officer" | "manager";
  chips: string[];
}

export default function SignInPicker({ users }: { users: PickerUser[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signIn(u: PickerUser) {
    setBusy(u.id);
    setError(null);
    const res = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id }) });
    if (!res.ok) {
      setBusy(null);
      setError("Could not sign in. Please try again.");
      return;
    }
    router.push(u.role === "officer" ? "/officer" : u.role === "manager" ? "/manager" : "/claims");
    router.refresh();
  }

  const groups: { title: string; role: PickerUser["role"] }[] = [
    { title: "Drivers reporting an accident", role: "claimant" },
    { title: "Claims officers", role: "officer" },
    { title: "Team manager", role: "manager" },
  ];

  return (
    <div className="space-y-8">
      {error && <p role="alert" className="rounded-xl border border-coral bg-coral/10 p-3">{error}</p>}
      {groups.map((g) => (
        <section key={g.role} aria-labelledby={`grp-${g.role}`} className="space-y-3">
          <h2 id={`grp-${g.role}`} className="text-lg font-semibold">{g.title}</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {users.filter((u) => u.role === g.role).map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => signIn(u)}
                  disabled={busy !== null}
                  className={cx(
                    "group w-full rounded-2xl text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea",
                    "disabled:opacity-60",
                  )}
                >
                  <span className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-card p-5 shadow-sm transition group-hover:border-sea">
                    <span className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sand text-ink">
                        <UserRound aria-hidden size={22} />
                      </span>
                      <span className="text-lg font-semibold">{u.name}</span>
                      <ArrowRight aria-hidden size={18} className="ml-auto text-sea" />
                    </span>
                    {u.role === "claimant" ? (
                      <span className="flex flex-wrap gap-1.5">
                        <span className="sr-only">Stated needs:</span>
                        {u.chips.length > 0 ? u.chips.map((c) => <Badge key={c} tone="sea">{c}</Badge>) : <Badge>No special needs set</Badge>}
                      </span>
                    ) : (
                      <span className="text-sm text-muted">
                        {u.role === "manager" ? "Team workload, escalations, reassign claims. Cannot approve or reject." : "Dense queue, urgency score, AI hint. No adaptive screens."}
                      </span>
                    )}
                    <span className="text-sm text-muted">{busy === u.id ? "Signing in…" : `Continue as ${u.name}`}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
