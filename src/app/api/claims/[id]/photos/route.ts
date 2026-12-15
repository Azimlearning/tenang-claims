/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-23
 * Human review: — — (pending)
 */
import { after } from "next/server";
import { describePhoto } from "@/ai/vision";
import { HttpError, requireOwnerOrOfficer, requireRole, requireUser } from "@/auth/guard";
import { PHOTO_LIMITS, sniffImage } from "@/core/photos";
import { INCIDENT_LABEL } from "@/core/types";
import { getStore } from "@/db/store";
import { apiHandler, json } from "@/server/http";
import { limitAiCalls } from "@/server/ratelimit";

const MAX_BODY_BYTES = 3 * 1024 * 1024; // a 2 MB photo plus the multipart wrapper

// Claim photos (D-37).
// GET: list photo info for anyone who may read the claim (owner, officer, manager).
// POST: the claim's owner uploads ONE photo as multipart field "photo" while the claim is open.

export const GET = apiHandler(async (_req: Request, ctx: RouteContext<"/api/claims/[id]/photos">) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const store = getStore();
  requireOwnerOrOfficer(user, store.getClaim(id));
  return json({ photos: store.listPhotos(id), notes: store.getPhotoNotes(id) });
});

export const POST = apiHandler(async (req: Request, ctx: RouteContext<"/api/claims/[id]/photos">) => {
  const user = await requireRole("claimant");
  const { id } = await ctx.params;
  const store = getStore();
  const claim = requireOwnerOrOfficer(user, store.getClaim(id));
  if (claim.claimantId !== user.id) throw new HttpError(403, "This is not your claim.");
  if (claim.status === "approved" || claim.status === "rejected") throw new HttpError(409, "This claim is closed. Photos can no longer be added.");

  // S-08: refuse an oversized body from its header before reading it (the exact byte check below stays).
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) throw new HttpError(413, "The photo is too large (2 MB at most).");
  limitAiCalls("photos", user.id);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new HttpError(400, "Send the photo as multipart form data in the field \"photo\".");
  }
  const file = form.get("photo");
  if (!(file instanceof Blob)) throw new HttpError(400, "No photo was attached.");
  if (file.size === 0) throw new HttpError(400, "The photo is empty.");
  if (file.size > PHOTO_LIMITS.maxBytes) throw new HttpError(413, "The photo is too large (2 MB at most).");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(bytes); // the bytes decide, not the file name or the browser's label
  if (!mime) throw new HttpError(415, "Only JPEG, PNG or WebP photos can be added.");

  const saved = store.addPhoto(id, mime, bytes, user.id);
  if ("error" in saved) throw new HttpError(409, saved.error);
  // D-34: a vision model writes the photo's notes AFTER the response, so the upload stays fast. describePhoto never throws.
  const photoId = saved.id;
  const photoCtx = { what: INCIDENT_LABEL[claim.what], description: claim.description };
  after(async () => {
    const note = await describePhoto(bytes, mime, photoCtx);
    getStore().setPhotoNote(id, photoId, note);
  });
  return json({ photo: saved }, 201);
});
