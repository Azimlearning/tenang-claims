/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";

// Optional photo picker. Files are shown as local previews only: nothing is uploaded in this demo.
export default function PhotoPreview({ id = "photo-input" }: { id?: string }) {
  const [urls, setUrls] = useState<string[]>([]);
  const live = useRef<string[]>([]);

  useEffect(() => {
    const urlsAtMount = live;
    return () => urlsAtMount.current.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  function onChange(files: FileList | null) {
    live.current.forEach((u) => URL.revokeObjectURL(u));
    live.current = Array.from(files ?? []).filter((f) => f.type.startsWith("image/")).map((f) => URL.createObjectURL(f));
    setUrls(live.current);
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-sea px-4 py-3 font-medium text-sea focus-within:outline focus-within:outline-2 focus-within:outline-sea">
        <ImagePlus aria-hidden size={20} /> Choose photos (optional)
        <input id={id} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => onChange(e.target.files)} />
      </label>
      <p className="text-sm text-muted">Preview only in this demo. Photos are not uploaded.</p>
      {urls.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Photo previews">
          {urls.map((u, i) => (
            <li key={u}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt={`Selected photo ${i + 1}`} className="h-20 w-20 rounded-xl object-cover" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
