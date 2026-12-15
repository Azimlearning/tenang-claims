/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { cookies } from "next/headers";
import { z } from "zod";
import { HttpError, requireOwnerOrOfficer, requireUser } from "@/auth/guard";
import { buildPins } from "@/core/pins";
import { getStore } from "@/db/store";
import { buildReportPins, type ScreenPins } from "@/genui/plan";
import { GENUI_MODES, defaultMode, getPlan, type GenuiMode } from "@/genui/source";
import { apiHandler, json } from "@/server/http";
import { GENUI_COOKIE, serverNow } from "@/app/api/_lib/common";

const Query = z.object({
  screen: z.enum(["report", "track"]),
  claimId: z.string().max(32).optional(),
  mode: z.enum(GENUI_MODES).optional(),
  as: z.string().max(64).optional(),
});

// The adaptive plan for a screen. Needs come from the signed-in claimant; an officer on /demo/compare may
// preview a claimant's needs with ?as=<claimantId> (officers only).
export const GET = apiHandler(async (req: Request) => {
  const user = await requireUser();
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) throw new HttpError(400, `Invalid query: ${parsed.error.issues[0].path.join(".")} — ${parsed.error.issues[0].message}`);
  const q = parsed.data;
  const store = getStore();

  let needs = user.needs;
  if (q.as) {
    if (user.role !== "officer") throw new HttpError(403, "Only an officer can preview another person's needs.");
    const target = store.getUser(q.as);
    if (!target || target.role !== "claimant") throw new HttpError(400, "`as` must be an existing claimant.");
    needs = target.needs;
  }

  // Mode precedence: query → cookie → GENUI_MODE env default.
  const cookieMode = (await cookies()).get(GENUI_COOKIE)?.value;
  const mode: GenuiMode = q.mode ?? ((GENUI_MODES as readonly string[]).includes(cookieMode ?? "") ? (cookieMode as GenuiMode) : defaultMode());

  let pins: ScreenPins;
  let description: string | undefined;
  if (q.screen === "report") {
    pins = { screen: "report", pins: buildReportPins() };
  } else {
    if (!q.claimId) throw new HttpError(400, "claimId is required for the track screen.");
    const claim = requireOwnerOrOfficer(user, store.getClaim(q.claimId));
    pins = { screen: "track", pins: buildPins(claim, store.getHistory(claim.id), serverNow()) };
    description = claim.description; // untrusted: only passed to the model inside a delimited data block
  }
  return json(await getPlan({ screen: q.screen, needs, pins, mode, description }));
});
