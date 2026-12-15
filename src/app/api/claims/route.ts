/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { after } from "next/server";
import { z } from "zod";
import { triageClaim } from "@/ai/triage";
import { HttpError, requireRole } from "@/auth/guard";
import { parseRinggitToSen } from "@/core/money";
import { checkClaimAgainstPolicies } from "@/core/policy";
import { INCIDENT_KINDS, LINES, kindsFor } from "@/core/types";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";
import { serverNow } from "@/app/api/_lib/common";
import { flushOutboxAfterResponse } from "@/app/api/_lib/notify";
import { notifyClaimReceived } from "@/notify/events";

// Report a claim. Length limits stop oversized input (brief §12 hardening).
// D-30: a car claim needs a plate, a home claim needs an address, and each line allows only its own incident types.
const Body = z
  .object({
    line: z.enum(LINES).default("vehicle"),
    what: z.enum(INCIDENT_KINDS),
    incidentAt: z.iso.datetime({ offset: true }),
    location: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(2000),
    plate: z.string().trim().max(15).default(""),
    address: z.string().trim().max(200).default(""),
    injured: z.boolean(),
    drivable: z.boolean(),
    policeReportFiled: z.boolean(),
    estimate: z.string().trim().max(20).optional(),
  })
  .superRefine((b, ctx) => {
    if (!kindsFor(b.line).includes(b.what)) ctx.addIssue({ code: "custom", path: ["what"], message: "That incident type is not part of this cover." });
    if (b.line === "vehicle" && !b.plate) ctx.addIssue({ code: "custom", path: ["plate"], message: "Please enter your number plate." });
    if (b.line === "property" && !b.address) ctx.addIssue({ code: "custom", path: ["address"], message: "Please enter the property address." });
  });

export const POST = apiHandler(async (req: Request) => {
  const user = await requireRole("claimant");
  const body = await parseBody(req, Body);
  const now = serverNow();

  const incident = new Date(body.incidentAt);
  if (incident.getTime() > now.getTime()) throw new HttpError(400, "The accident time cannot be in the future.");

  let estimatedSen: number | null = null;
  if (body.estimate) {
    estimatedSen = parseRinggitToSen(body.estimate);
    if (estimatedSen === null) throw new HttpError(400, "Estimate must be an amount in RM, e.g. 1450.50.");
  }

  const store = getStore();
  // D-31: a claim needs an active policy that covers the incident, and the estimate may not exceed its insured amount.
  const check = checkClaimAgainstPolicies(store.listPoliciesFor(user.id), body.line, body.what, estimatedSen);
  if (!check.ok) throw new HttpError(400, check.message);

  const claim = store.createClaim(
    {
      line: body.line, what: body.what, incidentAt: incident.toISOString(), location: body.location, description: body.description,
      plate: body.plate, address: body.address,
      injured: body.injured, drivable: body.drivable, policeReportFiled: body.policeReportFiled, estimatedSen,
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

  return json({ claim }, 201);
});
