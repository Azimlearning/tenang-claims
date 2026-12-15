/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { HOUR_MS } from "../core/clock";
import { buildPins } from "../core/pins";
import type { Status } from "../core/status";
import type { Claim, HistoryRow, Needs } from "../core/types";
import { SEED_USERS } from "../db/seed";
import { buildReportPins, type ScreenPins } from "./plan";

// Test helpers only (used by *.test.ts in genui/). Fixed "now" so every number is repeatable.

export const NOW = new Date("2026-12-15T04:00:00Z");
export const NEEDS_AHMAD: Needs = SEED_USERS.find((u) => u.id === "ahmad")!.needs; // big text + one step + pictures
export const NEEDS_AINA: Needs = SEED_USERS.find((u) => u.id === "aina")!.needs; // in a hurry

export function makeClaim(status: Status = "info_requested", over: Partial<Claim> = {}): Claim {
  const incidentAt = new Date(NOW.getTime() - 20 * HOUR_MS).toISOString();
  return {
    id: "TN-1001", claimantId: "ahmad", claimantName: "Pakcik Ahmad",
    assigneeId: status === "submitted" ? null : "meiling", assigneeName: status === "submitted" ? null : "Officer Mei Ling",
    status, what: "collision", incidentAt, location: "Persiaran Kayangan, Shah Alam",
    description: "Low-speed collision at a junction. Side mirror damaged.", line: "vehicle", policyId: null, plate: "BKD 2002", address: "",
    injured: false, drivable: true, policeReportFiled: false, estimatedSen: 145050, keywordHits: [], duplicateOf: null, aiHint: null, claimantUrgent: false, urgentReason: null, urgentNote: null, urgentAt: null,
    createdAt: incidentAt, updatedAt: new Date(NOW.getTime() - 2 * HOUR_MS).toISOString(), ...over,
  };
}

/** History that matches the status, built from the allowed path. */
export function makeHistory(status: Status): HistoryRow[] {
  const path: Status[] = ["submitted", "in_review", "info_requested", "in_review", "approved"];
  const upto: Record<Status, number> = { submitted: 0, in_review: 1, info_requested: 2, approved: 4, rejected: 1 };
  const rows = path.slice(0, upto[status] + 1).map<HistoryRow>((to, i, all) => ({
    id: i + 1, claimId: "TN-1001", actorId: i === 0 ? "ahmad" : "meiling", actorName: i === 0 ? "Pakcik Ahmad" : "Officer Mei Ling",
    fromStatus: i === 0 ? null : all[i - 1], toStatus: to, reason: i === 2 ? "Please upload a photo of the other car's number plate." : i === 0 ? "Claim reported" : null,
    at: new Date(NOW.getTime() - (10 - i) * HOUR_MS).toISOString(),
  }));
  if (status === "rejected") rows.push({ ...rows[1], id: 3, fromStatus: "in_review", toStatus: "rejected", reason: "Not covered." });
  return rows;
}

export function trackPins(status: Status = "info_requested", over: Partial<Claim> = {}): ScreenPins {
  return { screen: "track", pins: buildPins(makeClaim(status, over), makeHistory(status), NOW) };
}
export const reportPins = (): ScreenPins => ({ screen: "report", pins: buildReportPins() });
