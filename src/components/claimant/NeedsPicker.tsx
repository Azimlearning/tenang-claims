/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";
import type { Needs } from "../../core/types";
import { Button, cx } from "../ui/primitives";
import ProfilePicker from "../genui/ProfilePicker";
import { NEED_OPTIONS, toggleNeed } from "./needs";

// Ready-made profiles first (they only set the toggles), then checkbox cards for each need.
// "One step" and "hurry" cannot both be on: picking one switches the other off.
// Native checkboxes keep keyboard and screen-reader behaviour.

export default function NeedsPicker({ initial }: { initial: Needs }) {
  const router = useRouter();
  const [needs, setNeeds] = useState<Needs>(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  function toggle(key: keyof Needs) {
    setState("idle");
    setNeeds((n) => toggleNeed(n, key));
  }

  async function save() {
    setState("saving");
    const res = await fetch("/api/me/needs", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ needs }) });
    setState(res.ok ? "saved" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <div className={cx("space-y-6", needs.bigText && "text-scale-large")}>
      <ProfilePicker
        variant="cards"
        needs={needs}
        onPick={(p) => {
          setState("idle");
          setNeeds({ ...p.needs });
        }}
      />

      <fieldset className="space-y-3">
        <legend className="mb-2 font-semibold">Or choose each one yourself</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {NEED_OPTIONS.map((o) => (
            <label key={o.key} className="block cursor-pointer">
              <input type="checkbox" className="peer sr-only" checked={!!needs[o.key]} onChange={() => toggle(o.key)} />
              <span className="flex h-full gap-3 rounded-2xl border-2 border-line bg-card p-4 transition peer-checked:border-sea peer-checked:bg-sea/10 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sea">
                <span aria-hidden className={cx("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2", needs[o.key] ? "border-sea bg-sea text-white" : "border-muted")}>
                  {needs[o.key] && <Check size={16} strokeWidth={3} />}
                </span>
                <span>
                  <span className="block font-semibold">{o.label}</span>
                  <span className="block text-sm text-muted">{o.hint}</span>
                </span>
              </span>
            </label>
          ))}
        </div>
        <p className="text-sm text-muted">&ldquo;One step at a time&rdquo; and &ldquo;I&rsquo;m in a hurry&rdquo; cannot both be on.</p>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={save} disabled={state === "saving"}>{state === "saving" ? "Saving…" : "Save my choices"}</Button>
        <Link href="/claim/new" className="rounded-lg font-medium text-sea underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">
          Report an accident
        </Link>
        <Link href="/claims" className="rounded-lg font-medium text-sea underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">
          My claims
        </Link>
        <span role="status" className="text-sm">
          {state === "saved" && "Saved. Your screens will now adapt."}
          {state === "error" && "Could not save. Please try again."}
        </span>
      </div>
    </div>
  );
}
