/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import PhotoPreview from "./PhotoPreview";
import type { BlockProps } from "./context";

// Angles to photograph. The angle list is pinned; the model only chooses whether picture hints show.
// The ticks are local only, and so are the previews (nothing is uploaded in this demo).
export default function PhotoChecklist({ slots }: BlockProps) {
  const angles = (slots.angles as string[]) ?? [];
  const hints = slots.pictureHints !== false;
  const [done, setDone] = useState<Set<string>>(new Set());
  const toggle = (a: string) =>
    setDone((d) => {
      const n = new Set(d);
      if (!n.delete(a)) n.add(a);
      return n;
    });
  return (
    <section aria-label="Photo checklist" className="space-y-3 rounded-2xl border border-line bg-card p-5">
      <h2 className="text-lg font-semibold">Photos help your officer (optional)</h2>
      <ul className="space-y-1">
        {angles.map((a) => (
          <li key={a}>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg py-1">
              <input type="checkbox" checked={done.has(a)} onChange={() => toggle(a)} className="h-5 w-5 accent-[#0f766e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea" />
              {hints && <Camera aria-hidden size={18} className="text-sea" />}
              <span>{a}</span>
            </label>
          </li>
        ))}
      </ul>
      <PhotoPreview id="photo-checklist-input" />
    </section>
  );
}
