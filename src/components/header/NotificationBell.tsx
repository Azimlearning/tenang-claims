/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-19
 * Human review: — — (pending)
 */
"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import type { Notification } from "../../core/notifications";

// Claimant-only bell (D-33). Polls every 20 s while the tab is visible, fetches again on open, and shows one gentle
// toast per new unread update. Disclosure pattern: the button toggles a region; Esc closes and returns focus to the button.

const POLL_MS = 20_000;
const SEEN_KEY = "tenang_notif_seen";

interface Payload {
  items: Notification[];
  unread: number;
}

const whenLabel = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export default function NotificationBell() {
  const [data, setData] = useState<Payload>({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; claimId: string } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const seen = useRef<Set<number> | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const next = (await res.json()) as Payload;
      setData(next);
      if (!seen.current) {
        try {
          seen.current = new Set<number>(JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]"));
        } catch {
          seen.current = new Set();
        }
      }
      const fresh = next.items.filter((n) => !n.readAt && !seen.current!.has(n.id));
      if (fresh.length > 0) {
        fresh.forEach((n) => seen.current!.add(n.id));
        try {
          sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen.current]));
        } catch {
          // storage unavailable: the toast may show again next time, which is harmless
        }
        setToast({ id: fresh[0].id, claimId: fresh[0].claimId });
      }
    } catch {
      // offline or signed out: keep what we have
    }
  }, []);

  // Poll while the tab is visible.
  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    const tick = () => {
      if (document.visibilityState === "visible") void load();
    };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [load]);

  // Toast goes away by itself.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(t);
  }, [toast]);

  // Esc closes; a click outside closes.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onDown = (e: MouseEvent) => {
      const el = e.target as Node;
      if (!panelRef.current?.contains(el) && !buttonRef.current?.contains(el)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  // Focus moves into the panel when it opens.
  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  async function markRead(body: { ids: number[] } | { all: true }) {
    // Optimistic: the badge drops at once; the next poll corrects it if the call failed.
    setData((d) => {
      const all = "all" in body;
      const items = d.items.map((n) => (all || body.ids.includes(n.id) ? { ...n, readAt: n.readAt ?? new Date().toISOString() } : n));
      return { items, unread: items.filter((n) => !n.readAt).length };
    });
    try {
      await fetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    } catch {
      // ignore
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) void load();
  }

  const unread = data.unread;
  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="notif-panel"
        aria-label={unread > 0 ? `Updates, ${unread} unread` : "Updates"}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-card text-ink hover:bg-sand/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea"
      >
        <Bell aria-hidden size={18} />
        {unread > 0 && (
          <span aria-hidden className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1 text-xs font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          id="notif-panel"
          ref={panelRef}
          tabIndex={-1}
          role="region"
          aria-label="Claim updates"
          className="fixed inset-x-4 top-16 z-40 max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-card p-3 text-ink shadow-lg focus:outline-none sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">Updates</h2>
            {unread > 0 && (
              <button type="button" onClick={() => void markRead({ all: true })} className="rounded-md px-2 py-1 text-sm font-medium text-sea underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">
                Mark all as read
              </button>
            )}
          </div>
          {data.items.length === 0 ? (
            <p className="px-1 py-4 text-sm text-muted">No updates yet. We will tell you here when your claim moves.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.items.map((n) => (
                <li key={n.id}>
                  <Link
                    href={`/claim/${n.claimId}`}
                    onClick={() => {
                      if (!n.readAt) void markRead({ ids: [n.id] });
                      setOpen(false);
                    }}
                    className={`block rounded-xl border p-3 hover:bg-sand/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea ${n.readAt ? "border-line" : "border-sea bg-sea/5"}`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold">{n.title}</span>
                      {!n.readAt && <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-coral" role="img" aria-label="Unread" />}
                    </span>
                    <span className="mt-1 block text-sm">{n.body}</span>
                    {n.quote && (
                      <span className="mt-2 block rounded-lg border-l-4 border-amber bg-sand/40 px-3 py-2 text-sm">
                        <span className="block text-xs font-semibold text-muted">Your officer asks</span>
                        <q className="block">{n.quote}</q>
                      </span>
                    )}
                    <span className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      <span>{n.source === "template" ? "Standard message" : "Written for you by AI"}</span>
                      <span aria-hidden>·</span>
                      <span>{whenLabel(n.createdAt)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {toast && (
        <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-50 flex max-w-xs items-center gap-3 rounded-2xl border border-line border-l-4 border-l-sea bg-card px-4 py-3 text-ink shadow-lg">
          <Link href={`/claim/${toast.claimId}`} onClick={() => setToast(null)} className="text-sm font-medium underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">
            Update on {toast.claimId}
          </Link>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="rounded-md p-1 text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">
            <X aria-hidden size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
