/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import { cx } from "../ui/primitives";
import PhotoPreview from "./PhotoPreview";
import { headingClass, shell, type BlockProps } from "./context";

// Angles to photograph. The angle list is pinned; the model only chooses whether picture hints show.
// The ticks are local only, and so are the previews (nothing is uploaded in this demo).
export default function PhotoChecklist({ slots, ctx }: BlockProps) {
  const roomy = ctx.density === "roomy";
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
    <section aria-label="Photo checklist" className={shell(ctx)}>
      <h2 className={headingClass(ctx)}>Photos help your officer (optional)</h2>
      <ul className="space-y-1">
        {angles.map((a) => (
          <li key={a}>
            <label className={cx("flex cursor-pointer items-center gap-3 rounded-lg", roomy ? "py-2 text-lg" : "py-1")}>
              <input type="checkbox" checked={done.has(a)} onChange={() => toggle(a)} className={cx("accent-sea focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea", roomy ? "h-7 w-7" : "h-5 w-5")} />
              {hints && <Camera aria-hidden size={roomy ? 26 : 18} className="text-sea" />}
              <span>{a}</span>
            </label>
          </li>
        ))}
      </ul>
      <PhotoPreview id="photo-checklist-input" />
    </section>
  );
}
