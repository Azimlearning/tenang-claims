/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B, AI_JOURNAL.md#J-14, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { cookies } from "next/headers";
import { z } from "zod";
import { HttpError, requireOwnerOrOfficer, requireUser } from "@/auth/guard";
import { buildPins } from "@/core/pins";
import { LINES } from "@/core/types";
import { getStore } from "@/db/store";
import { buildReportPins, type ScreenPins } from "@/genui/plan";
import { SITUATION_PREVIEWS, type Situation } from "@/genui/situation";
import { NEED_KEYS } from "@/core/types";
import { GENUI_MODES, defaultMode, getPlan, type GenuiMode } from "@/genui/source";
import { apiHandler, json } from "@/server/http";
import { GENUI_COOKIE, serverNow } from "@/app/api/_lib/common";
import { reportSituation, trackSituation } from "@/app/api/_lib/situation";

// "?needs=bigText,pictures" (or "?needs=" for none): a preview of the claimant's OWN screen with other needs.
const NeedsParam = z
  .string()
  .max(64)
  .transform((s) => (s ? s.split(",") : []))
  .pipe(z.array(z.enum(NEED_KEYS)).max(NEED_KEYS.length))
  .refine((a) => !(a.includes("oneStep") && a.includes("hurry")), "oneStep and hurry cannot both be on");

const Query = z.object({
  screen: z.enum(["report", "track"]),
  claimId: z.string().max(32).optional(),
  mode: z.enum(GENUI_MODES).optional(),
  as: z.string().max(64).optional(),
  needs: NeedsParam.optional(),
  // "?situation=roadside,helping": what the claimant said in the quiz. For this one preview only, never saved.
  situation: z
    .string()
    .max(64)
    .transform((s) => (s ? s.split(",") : []))
    .pipe(z.array(z.enum(SITUATION_PREVIEWS)).max(SITUATION_PREVIEWS.length))
    .optional(),
  /** Report screen only: which cover the form is for (D-30). Defaults to a car claim. */
  line: z.enum(LINES).optional(),
});

// The adaptive plan for a screen. Needs come from the signed-in claimant; an officer on /demo/compare may
// preview a claimant's needs with ?as=<claimantId> (officers only). A signed-in claimant may preview their OWN
// screen with other needs (?needs=…, the "Adapt this screen" panel). It never saves; saving is PUT /api/me/needs.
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
  if (q.needs !== undefined) {
    if (q.as) throw new HttpError(400, "Use either `as` or `needs`, not both.");
    if (user.role !== "claimant") throw new HttpError(403, "Only a claimant can preview their own screen with other needs.");
    const on = q.needs;
    needs = Object.fromEntries(NEED_KEYS.map((k) => [k, on.includes(k)])) as unknown as typeof needs;
  }
  if (q.situation !== undefined && (user.role !== "claimant" || q.as)) throw new HttpError(403, "Only a claimant can preview their own situation.");
  const preview = q.situation ?? [];

  // Mode precedence: query → cookie → GENUI_MODE env default.
  // The demo-mode cookie is honoured for staff only; a claimant always gets the default (live AI when keys exist).
  const cookieMode = user.role === "claimant" ? undefined : (await cookies()).get(GENUI_COOKIE)?.value;
  const mode: GenuiMode = q.mode ?? ((GENUI_MODES as readonly string[]).includes(cookieMode ?? "") ? (cookieMode as GenuiMode) : defaultMode());

  let pins: ScreenPins;
  let description: string | undefined;
  let situation: Situation;
  if (q.screen === "report") {
    pins = { screen: "report", pins: buildReportPins(q.line ?? "vehicle") };
    situation = reportSituation(store, q.as ?? user.id, serverNow(), preview);
  } else {
    if (!q.claimId) throw new HttpError(400, "claimId is required for the track screen.");
    const claim = requireOwnerOrOfficer(user, store.getClaim(q.claimId));
    pins = { screen: "track", pins: buildPins(claim, store.getHistory(claim.id), serverNow()) };
    description = claim.description; // untrusted: only passed to the model inside a delimited data block
    situation = trackSituation(store, claim, serverNow(), preview);
  }
  return json(await getPlan({ screen: q.screen, needs, pins, mode, description, situation }));
});
