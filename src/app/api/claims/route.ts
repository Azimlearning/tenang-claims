/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B, AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
import { after } from "next/server";
import { z } from "zod";
import { triageClaim } from "@/ai/triage";
import { HttpError, requireRole } from "@/auth/guard";
import { formatSen, parseRinggitToSen } from "@/core/money";
import { checkClaimAgainstPolicy } from "@/core/policy";
import { INCIDENT_KINDS, LINES, URGENT_REASONS } from "@/core/types";
import { getStore } from "@/db/store";
import { apiError, apiHandler, json, parseBody } from "@/server/http";
import { t } from "@/i18n/en";
import { serverNow } from "@/app/api/_lib/common";
import { flushOutboxAfterResponse } from "@/app/api/_lib/notify";
import { notifyClaimReceived } from "@/notify/events";

// Report a claim. Length limits stop oversized input (brief §12 hardening).
// D-38: every claim is filed under one of the claimant's own policies. The policy decides the line and fixes the plate or
// address, so a `line`, `plate` or `address` from the client is never trusted (a `line` that disagrees is refused).
const Body = z.object({
  policyId: z.string().trim().min(1).max(64),
  line: z.enum(LINES).optional(),
  what: z.enum(INCIDENT_KINDS),
  incidentAt: z.iso.datetime({ offset: true }),
  location: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(2000),
  /** Ignored: the plate comes from the policy. Still accepted so older clients do not break. */
  plate: z.string().trim().max(15).optional(),
  address: z.string().trim().max(200).optional(),
  injured: z.boolean(),
  drivable: z.boolean(),
  policeReportFiled: z.boolean(),
  estimate: z.string().trim().max(20).optional(),
  /** Optional "super urgent" marker from the report form. */
  urgent: z.object({ reason: z.enum(URGENT_REASONS), note: z.string().trim().max(200).optional() }).optional(),
});

export const POST = apiHandler(async (req: Request) => {
  const user = await requireRole("claimant");
  const body = await parseBody(req, Body);
  const now = serverNow();
  const store = getStore();

  const policy = store.getPolicy(body.policyId);
  if (!policy) throw new HttpError(404, "Policy not found.");
  if (policy.holderId !== user.id) throw new HttpError(403, "This is not your policy.");
  if (body.line && body.line !== policy.line) return apiError(400, t("policy.err.line"), "line");

  let estimatedSen: number | null = null;
  if (body.estimate) {
    estimatedSen = parseRinggitToSen(body.estimate);
    if (estimatedSen === null) throw new HttpError(400, "Estimate must be an amount in RM, e.g. 1450.50.");
  }

  const incident = new Date(body.incidentAt);
  const check = checkClaimAgainstPolicy(policy, { what: body.what, incidentAt: incident.toISOString(), estimatedSen }, now);
  if (check.errors.length > 0) return apiError(400, check.errors[0].message, check.errors[0].field);
  // D-39: a claim can never ask for more than the policy insures. Hard refusal, not a flag.
  if (estimatedSen !== null && estimatedSen > policy.sumInsuredSen) {
    return apiError(400, t("policy.err.overSum").replace("{sum}", formatSen(policy.sumInsuredSen)), "estimate");
  }

  const claim = store.createClaim(
    {
      policyId: policy.id, what: body.what, incidentAt: incident.toISOString(), location: body.location, description: body.description,
      injured: body.injured, drivable: body.drivable, policeReportFiled: body.policeReportFiled, estimatedSen,
      urgent: body.urgent ? { reason: body.urgent.reason, note: body.urgent.note || null } : null,
    },
    user,
    now,
  );

  // AI triage hint for officers runs after the response so reporting stays fast. It never throws and
  // never changes the urgency score (D-09); any failure just leaves the hint empty.
  after(async () => {
    try {
      store.setAiHint(claim.id, await triageClaim(claim));
    } catch (e) {
      console.error("[tenang] triage failed:", (e as Error).message);
    }
  });

  // "We received your claim" email to the claimant (D-29). Sent after the response; never throws.
  notifyClaimReceived(store, claim, now);
  flushOutboxAfterResponse(store);

  return json({ claim, flags: check.flags }, 201);
});
