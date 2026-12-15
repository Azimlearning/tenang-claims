/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-16
 * Human review: — — (pending)
 */
import { z } from "zod";
import { HttpError, requireOwnerOrOfficer, requireUser } from "@/auth/guard";
import { getStore } from "@/db/store";
import { apiHandler } from "@/server/http";

const PhotoId = z.coerce.number().int().positive();

// One photo's bytes, for anyone who may read the claim (D-29). Served with the type sniffed at upload.
export const GET = apiHandler(async (_req: Request, ctx: RouteContext<"/api/claims/[id]/photos/[photoId]">) => {
  const user = await requireUser();
  const { id, photoId } = await ctx.params;
  const n = PhotoId.safeParse(photoId);
  if (!n.success) throw new HttpError(400, "Invalid photo id.");
  const store = getStore();
  requireOwnerOrOfficer(user, store.getClaim(id));
  const photo = store.getPhoto(id, n.data);
  if (!photo) throw new HttpError(404, "Photo not found.");
  return new Response(new Uint8Array(photo.data), {
    headers: {
      "Content-Type": photo.mime,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
});
