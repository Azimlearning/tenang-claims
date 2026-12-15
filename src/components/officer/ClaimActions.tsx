"use client";
/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, cx, inputClass } from "../ui/primitives";

// The buttons come from availableMoves() on the server, so this component never decides what is allowed.
// The API re-checks everything; any error it returns is shown here as plain text.

export interface MoveView {
  to: "in_review" | "info_requested" | "approved" | "rejected";
  label: string;
  reasonRequired: boolean;
  reasonLabel: string | null;
}

const VARIANT = { in_review: "primary", info_requested: "secondary", approved: "primary", rejected: "danger" } as const;

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string };
    return body.error ?? `Request failed (${res.status}).`;
  } catch {
    return `Request failed (${res.status}).`;
  }
}

export function ClaimActions({ claimId, moves }: { claimId: string; moves: MoveView[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<MoveView | null>(null);
  const [reason, setReason] = useState("");
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<"draft" | "send" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(move: MoveView, text: string) {
    setBusy("send");
    setError(null);
    try {
      const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/transition`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(move.reasonRequired || text.trim() ? { to: move.to, reason: text } : { to: move.to }),
      });
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      setOpen(null);
      setReason("");
      setDraftNote(null);
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function draft(move: MoveView) {
    setBusy("draft");
    setError(null);
    try {
      const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/draft`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: move.to }),
      });
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      const body = (await res.json()) as { draft: { text: string; source: string } };
      setReason(body.draft.text);
      setDraftNote(`AI draft (${body.draft.source}). Edit it, then send. Nothing is sent until you press the button.`);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(null);
    }
  }

  function choose(move: MoveView) {
    setError(null);
    setDraftNote(null);
    setReason("");
    if (move.reasonRequired) setOpen(move);
    else void send(move, "");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {moves.map((m) => (
          <Button
            key={m.to}
            variant={VARIANT[m.to]}
            disabled={busy !== null}
            aria-expanded={open?.to === m.to}
            className={cx(open && open.to !== m.to && "opacity-60")}
            onClick={() => choose(m)}
          >
            {m.label}
          </Button>
        ))}
      </div>

      {open && (
        <form
          className="space-y-2 rounded-xl border border-line bg-page p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(open, reason);
          }}
        >
          <label className="block space-y-1">
            <span className="block text-sm font-medium">{open.reasonLabel ?? "Reason"} (required)</span>
            <textarea
              className={cx(inputClass, "min-h-28 text-sm")}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={1000}
              required
            />
          </label>
          {draftNote && <p className="text-xs text-muted">{draftNote}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" disabled={busy !== null} onClick={() => void draft(open)}>
              {busy === "draft" ? "Drafting…" : "Draft with AI"}
            </Button>
            <Button type="submit" disabled={busy !== null || !reason.trim()}>
              {busy === "send" ? "Sending…" : `Confirm: ${open.label}`}
            </Button>
            <Button type="button" variant="ghost" disabled={busy !== null} onClick={() => setOpen(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-coral/40 bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-100">
          {error}
        </p>
      )}
    </div>
  );
}
