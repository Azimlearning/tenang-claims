/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending)
 */
import { REQUIRED_DOC_KEYS, REQUIRED_HOME_DOC_KEYS, t, type TextKey } from "../i18n/en";
import { countdown, infoReplyDue, kfkNoticeDue, policeReportDue } from "./deadlines";
import { holderFor, type Holder } from "./holder";
import { formatSen } from "./money";
import { STATUS_LABEL, availableMoves, type Status } from "./status";
import type { Claim, HistoryRow, Line } from "./types";

// buildPins(claim, history, now): the facts the UI must show, identical for every persona (D-06).
// Pure: same inputs → same output. The GenUI layer may arrange these, never change them.

export interface PinnedDeadline {
  key: "police" | "kfk" | "reply";
  ruleKey: TextKey;
  ruleText: string;
  dueAt: string;
  countdown: string;
  overdue: boolean;
  done: boolean;
}

export interface Pins {
  claimId: string;
  line: Line;
  status: Status;
  statusLabel: string;
  /** Every status in order, for the parcel-style tracker. */
  steps: { status: Status; label: string; reached: boolean; current: boolean }[];
  history: { from: string | null; to: string; who: string; reason: string | null; at: string }[];
  holder: Holder;
  holderDueAt: string | null;
  deadlines: PinnedDeadline[];
  estimate: string;
  requiredDocuments: string[];
  claimantActions: string[];
  /** The latest question from the officer, when waiting on the claimant. */
  openQuestion: string | null;
  legal: string[];
  /** Car claims only: the tow-truck warning. Null for home claims. */
  towWarning: { title: string; body: string } | null;
  /** Every number that appears in a pinned value. numberGuard allows only these. */
  numbers: string[];
}

export function extractNumbers(text: string): string[] {
  return (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ""));
}

export function buildPins(claim: Claim, history: HistoryRow[], now: Date): Pins {
  const incident = new Date(claim.incidentAt);
  // Every accepted change writes a history row, so "reached" = "appears in history".
  const finalStep: Status = claim.status === "rejected" ? "rejected" : "approved";
  const steps = (["submitted", "in_review", "info_requested", finalStep] as Status[]).map((s) => ({
    status: s,
    label: STATUS_LABEL[s],
    reached: s === claim.status || history.some((h) => h.toStatus === s),
    current: s === claim.status,
  }));

  const mk = (key: PinnedDeadline["key"], ruleKey: TextKey, due: Date, done: boolean): PinnedDeadline => {
    const c = countdown(due, now);
    return { key, ruleKey, ruleText: t(ruleKey), dueAt: due.toISOString(), countdown: done ? "done" : c.text, overdue: !done && c.overdue, done };
  };
  const closed = claim.status === "approved" || claim.status === "rejected";
  // Car claims: the 24-hour police report and the knock-for-knock notice (ASSUMED rules, A-01, A-02).
  // Home claims: neither applies. Their rules are pending review (D-30), so no deadline is invented for them.
  const isCar = claim.line !== "property";
  const deadlines: PinnedDeadline[] = isCar
    ? [
      mk("police", "rule.police", policeReportDue(incident), claim.policeReportFiled || closed),
      mk("kfk", "rule.kfk", kfkNoticeDue(incident), true /* reporting here counts as notice */),
    ]
    : [];
  let openQuestion: string | null = null;
  let holderDueAt: string | null = null;
  if (claim.status === "info_requested") {
    const req = [...history].reverse().find((h) => h.toStatus === "info_requested");
    if (req) {
      openQuestion = req.reason;
      const due = infoReplyDue(new Date(req.at));
      deadlines.push(mk("reply", "rule.reply", due, false));
      holderDueAt = due.toISOString();
    }
  }

  const holder = holderFor(claim.status, claim.assigneeName);
  const claimantActions = availableMoves(
    { status: claim.status, claimantId: claim.claimantId, assigneeId: claim.assigneeId },
    { id: claim.claimantId, role: "claimant" },
  ).map((m) => (m.to === "in_review" ? "Answer the officer's question" : STATUS_LABEL[m.to]));

  const pins: Omit<Pins, "numbers"> = {
    claimId: claim.id,
    line: claim.line,
    status: claim.status,
    statusLabel: STATUS_LABEL[claim.status],
    steps,
    history: history.map((h) => ({
      from: h.fromStatus ? STATUS_LABEL[h.fromStatus] : null,
      to: STATUS_LABEL[h.toStatus],
      who: h.actorName,
      reason: h.reason,
      at: h.at,
    })),
    holder,
    holderDueAt,
    deadlines,
    estimate: formatSen(claim.estimatedSen),
    requiredDocuments: (isCar ? REQUIRED_DOC_KEYS : REQUIRED_HOME_DOC_KEYS).map(t),
    claimantActions,
    openQuestion,
    legal: [t("legal.noPromise"), t("rule.footnote")],
    towWarning: isCar ? { title: t("tow.title"), body: t("tow.body") } : null,
  };

  // Collect numbers from every pinned string value (not from timestamps' machine format).
  const texts: string[] = [
    pins.claimId, pins.estimate, ...pins.deadlines.flatMap((d) => [d.ruleText, d.countdown]),
    ...pins.requiredDocuments, ...pins.legal, ...(pins.towWarning ? [pins.towWarning.body] : []), pins.holder.label,
  ];
  const numbers = [...new Set(texts.flatMap(extractNumbers))];
  return { ...pins, numbers };
}
