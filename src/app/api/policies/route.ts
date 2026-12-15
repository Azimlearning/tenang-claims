/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { z } from "zod";
import { HttpError, requireRole } from "@/auth/guard";
import { quote } from "@/core/policy";
import { LINES } from "@/core/types";
import { getStore } from "@/db/store";
import { apiHandler, json, parseBody } from "@/server/http";
import { serverNow } from "@/app/api/_lib/common";

// Buy a dummy policy (D-31). The totals are recomputed here from the cover ids: the browser never sets a price.
const Body = z.object({
  line: z.enum(LINES),
  coverIds: z.array(z.string().trim().min(1).max(40)).max(10),
});

export const POST = apiHandler(async (req: Request) => {
  const user = await requireRole("claimant");
  const body = await parseBody(req, Body);
  const q = quote(body.line, body.coverIds);
  if (!q) throw new HttpError(400, "Choose covers from the list.");
  const policy = getStore().createPolicy(
    { claimantId: user.id, line: body.line, coverIds: [...new Set(body.coverIds)], sumInsuredSen: q.sumInsuredSen, monthlySen: q.monthlySen },
    serverNow(),
  );
  return json({ policy }, 201);
});
