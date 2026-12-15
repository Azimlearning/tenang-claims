/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-20
 * Human review: — — (pending)
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, TriangleAlert } from "lucide-react";
import { missingAngles, type PhotoMeta, type PhotoNote } from "../../core/photos";
import { fmtDateTime } from "./format";

// The photo list with the AI photo notes under each picture (D-34). Notes arrive a few seconds after an upload, so while any
// photo has none yet the grid asks the photos route again every 3 s, for about 30 s. The AI describes; the officer decides.
const POLL_MS = 3000;
const POLL_MAX = 10;

type Notes = Record<number, PhotoNote | null>;

const SOURCE_LABEL: Record<PhotoNote["source"], string> = {
  openrouter: "Nemotron",
  anthropic: "Claude",
  mock: "offline placeholder",
  fallback: "AI unavailable",
};

export default function PhotoGrid({
  claimId,
  photos,
  initialNotes,
  allAngles,
  audience,
  showMissing,
}: {
  claimId: string;
  photos: PhotoMeta[];
  initialNotes: Notes;
  allAngles: string[];
  audience: "claimant" | "officer";
  /** Show the claim-level "Still useful to add" chips (claimant, while they can still add photos). */
  showMissing: boolean;
}) {
  const [notes, setNotes] = useState<Notes>(initialNotes);
  const [gaveUp, setGaveUp] = useState(false);
  const ids = photos.map((p) => p.id).join(",");
  const tries = useRef(0);

  // A new server render (after an upload) brings new photos and notes: take them and start the 30 s window again.
  // Adjusted during render (React's "reset state when a prop changes" pattern), not in an effect.
  const [seen, setSeen] = useState({ ids, initialNotes });
  if (seen.ids !== ids || seen.initialNotes !== initialNotes) {
    setSeen({ ids, initialNotes });
    setNotes(initialNotes);
    setGaveUp(false);
  }
  useEffect(() => {
    tries.current = 0;
  }, [ids, initialNotes]);

  const pending = photos.some((p) => notes[p.id] == null);
  useEffect(() => {
    if (!pending || gaveUp) return;
    const timer = setTimeout(async () => {
      tries.current += 1;
      try {
        const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/photos`, { cache: "no-store" });
        if (res.ok) setNotes(((await res.json()) as { notes: Notes }).notes ?? {});
      } catch {
        /* try again next tick */
      }
      if (tries.current >= POLL_MAX) setGaveUp(true);
    }, POLL_MS);
    return () => clearTimeout(timer);
  }, [pending, gaveUp, claimId, notes]);

  const missing = missingAngles(photos.map((p) => notes[p.id]), allAngles);
  const allDone = photos.length > 0 && !pending;

  return (
    <div className="space-y-3">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((p, i) => {
          const src = `/api/claims/${encodeURIComponent(claimId)}/photos/${p.id}`;
          const note = notes[p.id] ?? null;
          return (
            <li key={p.id} className="space-y-1">
              <a href={src} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl border border-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Claim photo ${i + 1}`} loading="lazy" className="aspect-square w-full object-cover" />
              </a>
              <p className="text-xs text-muted">Added {fmtDateTime(p.at)}</p>
              <NoteBlock note={note} audience={audience} waiting={!gaveUp} />
            </li>
          );
        })}
      </ul>
      {showMissing && photos.length > 0 && (
        <div className="space-y-1" data-testid="missing-angles">
          {allDone && missing.length === 0 ? (
            <p className="text-sm text-muted">All the recommended angles are covered. Thank you.</p>
          ) : missing.length > 0 ? (
            <>
              <p className="text-sm font-medium text-ink">Still useful to add{allDone ? "" : " (checking your photos)"}:</p>
              <ul className="flex flex-wrap gap-2" aria-label="Photo angles still useful to add">
                {missing.map((a) => (
                  <li key={a} className="rounded-full border border-line bg-page px-3 py-1 text-sm text-ink">{a}</li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

function NoteBlock({ note, audience, waiting }: { note: PhotoNote | null; audience: "claimant" | "officer"; waiting: boolean }) {
  if (!note) {
    return waiting ? (
      <p className="text-xs text-muted" role="status">
        <Sparkles aria-hidden size={12} className="mr-1 inline text-sea" />
        AI is looking at this photo…
      </p>
    ) : null;
  }
  const label = audience === "officer" ? `AI note (${SOURCE_LABEL[note.source]})` : "AI, checked by your officer";
  return (
    <div className="space-y-1 rounded-xl border border-line bg-page p-2 text-sm" aria-label="AI photo note">
      <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-muted">
        <Sparkles aria-hidden size={12} className="text-sea" /> AI photo note
      </p>
      <p className="break-words text-ink">{note.seen}</p>
      {note.damage.length > 0 && (
        <ul className="flex flex-wrap gap-1" aria-label="Damage seen">
          {note.damage.map((d) => (
            <li key={d} className="rounded-full bg-sand px-2 py-0.5 text-xs text-ink">{d}</li>
          ))}
        </ul>
      )}
      {!note.looksLikeVehicle && (
        <p role="note" className="flex items-start gap-1 rounded-lg border border-coral bg-coral/10 p-2 text-xs text-ink">
          <TriangleAlert aria-hidden size={14} className="mt-0.5 shrink-0 text-coral" />
          This photo may not show your car. Your officer will check it.
        </p>
      )}
      <p className="text-xs text-muted">
        {label}
        {audience === "officer" && ` · confidence: ${note.confidence}${note.needsReview ? " · needs a closer look" : ""}`}
      </p>
    </div>
  );
}
