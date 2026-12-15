/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-25
 * Human review: — — (pending)
 */
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { HttpError, requireRole } from "@/auth/guard";
import { planFor, quote } from "@/core/cover";
import { malaysiaDay } from "@/core/policy";
import { LINES, type Policy } from "@/core/types";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";
import { serverNow } from "@/app/api/_lib/common";

// Buy a dummy policy (D-39). The totals are recomputed here from the cover ids: the browser never sets a price.
// The policy is stored as a normal policy (D-38), so claims are checked against it like any other.
const DAY_MS = 86_400_000;
const Body = z.object({
  line: z.enum(LINES),
  coverIds: z.array(z.string().trim().min(1).max(40)).max(10),
  plate: z.string().trim().max(20).default(""),
  address: z.string().trim().max(200).default(""),
});

export const POST = apiHandler(async (req: Request) => {
  const user = await requireRole("claimant");
  const body = await parseBody(req, Body);
  const q = quote(body.line, body.coverIds);
  if (!q) throw new HttpError(400, "Choose covers from the list.");
  if (body.line === "vehicle" && !body.plate) throw new HttpError(400, "Enter the car's plate number.");
  if (body.line === "property" && !body.address) throw new HttpError(400, "Enter the property's address.");

  const now = serverNow();
  const { plan, addOns } = planFor(body.line, body.coverIds);
  const policy: Policy = {
    id: `pol-${randomUUID().slice(0, 8)}`,
    holderId: user.id,
    policyNo: `DEMO-${body.line === "vehicle" ? "MTR" : "HME"}-${Math.floor(10000 + Math.random() * 90000)}`,
    line: body.line,
    plan,
    plate: body.line === "vehicle" ? body.plate.toUpperCase() : "",
    address: body.line === "property" ? body.address : "",
    startsAt: malaysiaDay(now),
    endsAt: malaysiaDay(new Date(now.getTime() + 365 * DAY_MS)),
    sumInsuredSen: q.sumInsuredSen,
    excessSen: body.line === "vehicle" ? 40_000 : 50_000,
    addOns,
    coverIds: [...new Set(body.coverIds)],
    monthlySen: q.monthlySen,
  };
  getStore().insertPolicy(policy);
  return json({ policy: { id: policy.id } }, 201);
});
