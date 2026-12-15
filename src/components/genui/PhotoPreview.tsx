/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-16
 * Human review: — — (pending)
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { PHOTO_LIMITS } from "../../core/photos";
import { shrinkPhoto } from "../claimant/photoUpload";
import { useReportForm } from "./reportForm";

// Photo picker on the report form (D-29). Photos are shrunk in the browser and kept in the form state;
// the form uploads them right after the claim is created. Thumbnails are local previews until then.
export default function PhotoPreview({ id = "photo-input" }: { id?: string }) {
  const form = useReportForm();
  const [items, setItems] = useState<{ url: string; blob: Blob }[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const live = useRef<string[]>([]);

  useEffect(() => {
    const urlsAtMount = live;
    return () => urlsAtMount.current.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  function publish(next: { url: string; blob: Blob }[]) {
    setItems(next);
    live.current = next.map((i) => i.url);
    form?.setPhotos(next.map((i) => i.blob));
  }

  async function onChange(files: FileList | null) {
    const picked = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (picked.length === 0) return;
    setBusy(true);
    setNote(null);
    const room = PHOTO_LIMITS.maxPerClaim - items.length;
    const added: { url: string; blob: Blob }[] = [];
    let skipped = 0;
    for (const f of picked.slice(0, Math.max(0, room))) {
      try {
        const blob = await shrinkPhoto(f);
        if (blob.size > PHOTO_LIMITS.maxBytes) { skipped++; continue; }
        added.push({ url: URL.createObjectURL(blob), blob });
      } catch {
        skipped++;
      }
    }
    if (picked.length > room) setNote(`You can add up to ${PHOTO_LIMITS.maxPerClaim} photos.`);
    else if (skipped) setNote(`${skipped} photo${skipped > 1 ? "s" : ""} could not be read. Try a JPEG or PNG.`);
    publish([...items, ...added]);
    setBusy(false);
  }

  function remove(i: number) {
    URL.revokeObjectURL(items[i].url);
    publish(items.filter((_, k) => k !== i));
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-sea px-4 py-3 font-medium text-sea focus-within:outline focus-within:outline-2 focus-within:outline-sea">
        <ImagePlus aria-hidden size={20} /> {busy ? "Preparing photos…" : items.length ? "Add more photos" : "Choose photos (optional)"}
        <input id={id} type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(e) => { void onChange(e.target.files); e.target.value = ""; }} />
      </label>
      <p className="text-sm text-muted">
        {items.length ? `${items.length} photo${items.length > 1 ? "s" : ""} will be sent with your claim.` : "Photos help your officer. They are sent with your claim."}
      </p>
      {note && <p role="status" className="text-sm text-ink">{note}</p>}
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Photos to send">
          {items.map((p, i) => (
            <li key={p.url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Photo ${i + 1} to send`} className="h-20 w-20 rounded-xl object-cover" />
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute -right-2 -top-2 inline-flex h-6 w-6 items-center justify-center rounded-full border border-line bg-card text-ink shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
              >
                <X aria-hidden size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
