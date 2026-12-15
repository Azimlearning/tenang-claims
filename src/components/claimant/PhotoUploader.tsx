/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-16
 * Human review: — — (pending)
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { shrinkPhoto, uploadPhoto } from "./photoUpload";

// "Add photos" on the claimant's tracker, e.g. when the officer asks for one more picture (D-36).
export default function PhotoUploader({ claimId, remaining }: { claimId: string; remaining: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function onChange(files: FileList | null) {
    const picked = Array.from(files ?? []).filter((f) => f.type.startsWith("image/")).slice(0, remaining);
    if (picked.length === 0) return;
    setBusy(true);
    setNote(null);
    let ok = 0;
    let lastError: string | null = null;
    for (const f of picked) {
      try {
        const err = await uploadPhoto(claimId, await shrinkPhoto(f));
        if (err) lastError = err;
        else ok++;
      } catch {
        lastError = "A photo could not be read. Try a JPEG or PNG.";
      }
    }
    setBusy(false);
    setNote(lastError ? `${ok} added. ${lastError}` : `${ok} photo${ok === 1 ? "" : "s"} added.`);
    router.refresh();
  }

  return (
    <div className="space-y-1">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-sea px-4 py-3 font-medium text-sea focus-within:outline focus-within:outline-2 focus-within:outline-sea">
        <ImagePlus aria-hidden size={20} /> {busy ? "Sending photos…" : "Add photos"}
        <input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={(e) => { void onChange(e.target.files); e.target.value = ""; }} />
      </label>
      {note && <p role="status" className="text-sm text-ink">{note}</p>}
    </div>
  );
}
