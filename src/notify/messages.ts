/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import { STATUS_LABEL, type Status } from "../core/status";
import { t, type TextKey } from "../i18n/en";

// Pure: who gets an email for which event, and what it says (D-29). No I/O, no AI.
// Fixed words come from src/i18n/en.ts. The subject is built only from the claim id and a pinned heading,
// never from user text, so no header injection. User text (officer reason, claimant answer) is HTML-escaped.

export const NOTIFY_KINDS = ["received", "in_review", "info_requested", "answered", "approved", "rejected", "reassigned"] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];

export interface Recipient {
  id: string;
  name: string;
  role: "claimant" | "officer";
}

export interface Email {
  kind: NotifyKind;
  claimId: string;
  recipientId: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Fake address for a demo user. `.test` is a reserved TLD (RFC 2606), so nothing could ever reach a real inbox. */
export function userEmail(userId: string): string {
  return `${userId.replace(/[^a-z0-9._-]/gi, "")}@example.test`;
}

/** Which email a status move produces, and for whom. null = no email for this move. */
export function kindForMove(from: Status, to: Status): { kind: NotifyKind; audience: "claimant" | "assignee" } | null {
  if (from === "submitted" && to === "in_review") return { kind: "in_review", audience: "claimant" };
  if (from === "in_review" && to === "info_requested") return { kind: "info_requested", audience: "claimant" };
  if (from === "info_requested" && to === "in_review") return { kind: "answered", audience: "assignee" };
  if (from === "in_review" && to === "approved") return { kind: "approved", audience: "claimant" };
  if (from === "in_review" && to === "rejected") return { kind: "rejected", audience: "claimant" };
  return null;
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");
}

export interface BuildInput {
  kind: NotifyKind;
  claimId: string;
  /** Status after the event (shown in the email). */
  status: Status;
  recipient: Recipient;
  /** Display name of who caused the event (officer, claimant or manager). */
  actorName: string;
  /** Officer reason, claimant answer or reassign reason. Untrusted user text. */
  quote: string | null;
  baseUrl: string;
}

export function claimLink(baseUrl: string, claimId: string, role: Recipient["role"]): string {
  const base = baseUrl.replace(/\/+$/, "");
  const id = encodeURIComponent(claimId);
  return role === "officer" ? `${base}/officer/claim/${id}` : `${base}/claim/${id}`;
}

export function buildEmail(input: BuildInput): Email {
  const { kind, claimId, recipient } = input;
  const heading = t(`email.${kind}.heading` as TextKey);
  const body = fill(t(`email.${kind}.body` as TextKey), { actor: input.actorName });
  const cta = t(recipient.role === "officer" ? "email.cta.officer" : "email.cta.claimant");
  const link = claimLink(input.baseUrl, claimId, recipient.role);
  const statusLine = `Claim ${claimId} · Status: ${STATUS_LABEL[input.status]}`;
  const quote = input.quote?.trim() || null;
  const extra = kind === "info_requested" ? t("rule.reply") : null;
  const footer = t("email.footer");

  const text = [
    `Hi ${recipient.name},`,
    "",
    body,
    ...(quote ? ["", `  "${quote}"`] : []),
    ...(extra ? ["", extra] : []),
    "",
    statusLine,
    `${cta}: ${link}`,
    "",
    "--",
    footer,
  ].join("\n");

  const e = escapeHtml;
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#13293d">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px;border:1px solid #dbe4ee">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#4a6a8a">Tenang · Claim ${e(claimId)}</p>
<h1 style="margin:0 0 16px;font-size:22px">${e(heading)}</h1>
<p style="margin:0 0 12px">Hi ${e(recipient.name)},</p>
<p style="margin:0 0 12px">${e(body)}</p>
${quote ? `<blockquote style="margin:0 0 12px;padding:12px 16px;background:#eef4fa;border-left:4px solid #2a7ab8;white-space:pre-wrap">${e(quote)}</blockquote>` : ""}
${extra ? `<p style="margin:0 0 12px">${e(extra)}</p>` : ""}
<p style="margin:0 0 20px"><strong>Status:</strong> ${e(STATUS_LABEL[input.status])}</p>
<p style="margin:0 0 24px"><a href="${e(link)}" style="display:inline-block;background:#2a7ab8;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px">${e(cta)}</a></p>
<p style="margin:0;font-size:12px;color:#6b7f93">${e(footer)}</p>
</div></body></html>`;

  return {
    kind,
    claimId,
    recipientId: recipient.id,
    to: userEmail(recipient.id),
    subject: `[Tenang] ${claimId}: ${heading}`,
    text,
    html,
  };
}
