/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import type { DatabaseSync } from "node:sqlite";
import type { Email, NotifyKind } from "./messages";

// Outbox for status-change emails (D-29). Its own table, so the shared SCHEMA and the history hash chain
// are untouched. A row is written first, then sent later (after the HTTP response), so email can never
// block or roll back a status change.

export type OutboxStatus = "pending" | "sending" | "sent" | "failed" | "logged";
export const MAX_ATTEMPTS = 3;

export interface OutboxRow {
  id: number;
  claimId: string;
  recipientId: string;
  to: string;
  kind: NotifyKind;
  subject: string;
  text: string;
  html: string;
  status: OutboxStatus;
  attempts: number;
  error: string | null;
  createdAt: string;
  sentAt: string | null;
}

const OUTBOX_SCHEMA = `
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  claim_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  to_email TEXT NOT NULL,
  kind TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_text TEXT NOT NULL,
  body_html TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed','logged')),
  attempts INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  created_at TEXT NOT NULL,
  sent_at TEXT
);
CREATE INDEX IF NOT EXISTS notifications_claim ON notifications (claim_id);
CREATE INDEX IF NOT EXISTS notifications_status ON notifications (status);
`;

const ready = new WeakSet<DatabaseSync>();

/** Create the table on first use. Works on existing database files with no reset. */
export function ensureOutbox(db: DatabaseSync): void {
  if (ready.has(db)) return;
  db.exec(OUTBOX_SCHEMA);
  ready.add(db);
}

type Row = Record<string, unknown>;

function toRow(r: Row): OutboxRow {
  return {
    id: Number(r.id),
    claimId: String(r.claim_id),
    recipientId: String(r.recipient_id),
    to: String(r.to_email),
    kind: r.kind as NotifyKind,
    subject: String(r.subject),
    text: String(r.body_text),
    html: String(r.body_html),
    status: r.status as OutboxStatus,
    attempts: Number(r.attempts),
    error: (r.error as string) ?? null,
    createdAt: String(r.created_at),
    sentAt: (r.sent_at as string) ?? null,
  };
}

export function enqueue(db: DatabaseSync, email: Email, now: Date): number {
  ensureOutbox(db);
  const r = db
    .prepare(
      `INSERT INTO notifications (claim_id, recipient_id, to_email, kind, subject, body_text, body_html, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(email.claimId, email.recipientId, email.to, email.kind, email.subject, email.text, email.html, now.toISOString());
  return Number(r.lastInsertRowid);
}

/** Rows to try: new ones, and failed ones that still have attempts left. */
export function listSendable(db: DatabaseSync, limit = 20): OutboxRow[] {
  ensureOutbox(db);
  return (
    db
      .prepare("SELECT * FROM notifications WHERE status = 'pending' OR (status = 'failed' AND attempts < ?) ORDER BY id LIMIT ?")
      .all(MAX_ATTEMPTS, limit) as Row[]
  ).map(toRow);
}

/**
 * Atomically take a row for sending. Returns false if another sender already took it,
 * so two overlapping flushes never send the same email twice.
 */
export function claimForSending(db: DatabaseSync, id: number): boolean {
  const r = db
    .prepare("UPDATE notifications SET status = 'sending', attempts = attempts + 1 WHERE id = ? AND (status = 'pending' OR (status = 'failed' AND attempts < ?))")
    .run(id, MAX_ATTEMPTS);
  return Number(r.changes) === 1;
}

export function markResult(db: DatabaseSync, id: number, status: "sent" | "failed" | "logged", error: string | null, now: Date): void {
  db.prepare("UPDATE notifications SET status = ?, error = ?, sent_at = ? WHERE id = ?").run(
    status,
    error ? error.slice(0, 300) : null,
    status === "failed" ? null : now.toISOString(),
    id,
  );
}

export function listForClaim(db: DatabaseSync, claimId: string): OutboxRow[] {
  ensureOutbox(db);
  return (db.prepare("SELECT * FROM notifications WHERE claim_id = ? ORDER BY id").all(claimId) as Row[]).map(toRow);
}
