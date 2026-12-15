/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

// Password sign-in (D-23). POSTs /api/auth/login, then goes to the right home for the role.

export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username.trim(), password }),
    });
    if (!res.ok) {
      setBusy(false);
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Could not sign in. Please try again.");
      return;
    }
    const { user } = (await res.json()) as { user: { role: "claimant" | "officer" | "manager" } };
    router.push(user.role === "officer" ? "/officer" : user.role === "manager" ? "/manager" : "/claims");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line bg-card p-6 shadow-sm" aria-describedby={error ? "login-error" : undefined}>
      {error && (
        <p id="login-error" role="alert" className="rounded-xl border border-coral bg-coral/10 p-3">
          {error}
        </p>
      )}
      <label className="block space-y-1">
        <span className="text-sm font-medium">Username</span>
        <input
          name="username"
          autoComplete="username"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full rounded-xl border border-line bg-white px-3 py-2 text-black placeholder:text-neutral-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
        />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-line bg-white px-3 py-2 text-black placeholder:text-neutral-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
        />
      </label>
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-sea px-4 py-3 font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
