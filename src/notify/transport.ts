/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import nodemailer from "nodemailer";
import type { OutboxRow } from "./outbox";

// How an email leaves the app (D-28).
// - smtp: Mailtrap Email Testing sandbox. Every message lands in a test inbox; nothing reaches a real person.
//   Plain SMTP via nodemailer, so moving to a real provider later is a config change, not a code change.
// - console: no SMTP credentials set. Logs the subject and marks the row "logged". The demo still works with zero config.
// Credentials come only from .env.local. They are never logged.

export interface Mailer {
  kind: "smtp" | "console";
  send(row: Pick<OutboxRow, "to" | "subject" | "text" | "html">): Promise<void>;
}

export const DEFAULT_SMTP_HOST = "sandbox.smtp.mailtrap.io";
export const DEFAULT_SMTP_PORT = 2525;
export const DEFAULT_FROM = "Tenang Claims <claims@tenang.test>";

type Env = Record<string, string | undefined>;

export function smtpConfigFromEnv(env: Env): { host: string; port: number; user: string; pass: string; from: string } | null {
  const user = env.MAILTRAP_SMTP_USER?.trim();
  const pass = env.MAILTRAP_SMTP_PASS?.trim();
  if (!user || !pass) return null;
  const port = Number(env.MAILTRAP_SMTP_PORT || DEFAULT_SMTP_PORT);
  return {
    host: env.MAILTRAP_SMTP_HOST?.trim() || DEFAULT_SMTP_HOST,
    port: Number.isFinite(port) && port > 0 ? port : DEFAULT_SMTP_PORT,
    user,
    pass,
    from: env.NOTIFY_FROM?.trim() || DEFAULT_FROM,
  };
}

export const consoleMailer: Mailer = {
  kind: "console",
  async send(row) {
    console.info(`[tenang] email logged (no SMTP set): to=${row.to} subject="${row.subject}"`);
  },
};

const g = globalThis as unknown as { __tenangMailer?: { key: string; mailer: Mailer } };

/** One mailer per process (survives dev hot reload); rebuilt only if the config changes. */
export function mailerFromEnv(env: Env = process.env): Mailer {
  const cfg = smtpConfigFromEnv(env);
  if (!cfg) return consoleMailer;
  const key = `${cfg.host}:${cfg.port}:${cfg.user}:${cfg.from}`;
  if (g.__tenangMailer?.key === key) return g.__tenangMailer.mailer;
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    auth: { user: cfg.user, pass: cfg.pass },
    // Short timeouts: a slow mail server must never hang the server process.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  const mailer: Mailer = {
    kind: "smtp",
    async send(row) {
      await transporter.sendMail({ from: cfg.from, to: row.to, subject: row.subject, text: row.text, html: row.html });
    },
  };
  g.__tenangMailer = { key, mailer };
  return mailer;
}
