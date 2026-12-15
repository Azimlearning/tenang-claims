/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
"use client";

import type { ComponentType } from "react";
import { BookOpen, Check, Glasses, HandHelping, Sparkles, Zap, type LucideProps } from "lucide-react";
import type { Needs } from "../../core/types";
import { PROFILES, matchingProfile, type Profile, type ProfileIcon, type ProfileId } from "../../genui/profiles";
import { cx } from "../ui/primitives";

// Ready-made profiles as big cards (/me/needs) or quick chips (the "Adapt this screen" panel).
// A radio group: arrow keys move between profiles, the native input keeps keyboard and screen-reader behaviour.
// Picking one only sets the needs; the toggles below stay editable.

const ICONS: Record<ProfileIcon, ComponentType<LucideProps>> = { sparkles: Sparkles, glasses: Glasses, zap: Zap, book: BookOpen, "hand-helping": HandHelping };

export default function ProfilePicker({
  needs,
  onPick,
  variant,
  disabled,
  legend = "Start from a ready-made profile",
}: {
  needs: Needs;
  onPick: (p: Profile) => void;
  variant: "cards" | "chips";
  disabled?: boolean;
  legend?: string;
}) {
  const current: ProfileId | null = matchingProfile(needs)?.id ?? null;
  const name = `profile-${variant}`;
  return (
    <fieldset>
      <legend className={cx("mb-2 font-semibold", variant === "chips" && "text-sm")}>{legend}</legend>
      <div className={variant === "cards" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-wrap gap-2"}>
        {PROFILES.map((p) => {
          const Icon = ICONS[p.icon];
          const on = current === p.id;
          return (
            <label key={p.id} className={cx("block cursor-pointer", variant === "cards" && "h-full")}>
              <input type="radio" name={name} className="peer sr-only" checked={on} onChange={() => onPick(p)} disabled={disabled} />
              {variant === "cards" ? (
                <span className="flex h-full gap-3 rounded-2xl border-2 border-line bg-card p-4 transition peer-checked:border-sea peer-checked:bg-sea/10 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sea peer-disabled:opacity-60">
                  <Icon aria-hidden className="mt-0.5 h-8 w-8 shrink-0 text-sea" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 font-semibold">
                      {p.name} {on && <Check aria-hidden size={16} className="text-sea" strokeWidth={3} />}
                    </span>
                    <span className="block text-sm text-muted">{p.description}</span>
                  </span>
                </span>
              ) : (
                <span
                  title={p.description}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-card px-3 py-1.5 text-sm font-medium transition peer-checked:border-sea peer-checked:bg-sea/10 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sea peer-disabled:opacity-60"
                >
                  <Icon aria-hidden size={16} className="text-sea" /> {p.name}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
