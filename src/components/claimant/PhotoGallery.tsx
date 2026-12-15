/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-23
 * Human review: — — (pending)
 */
import { Camera } from "lucide-react";
import type { PhotoMeta, PhotoNote } from "../../core/photos";
import { Card } from "../ui/primitives";
import { PHOTO_ANGLES } from "../../genui/plan";
import PhotoGrid from "./PhotoGrid";
import PhotoUploader from "./PhotoUploader";

// Claim photos for the claimant's tracker and the officer/manager claim view (D-37).
// Images load from /api/claims/[id]/photos/[photoId], which checks the reader again.
export default function PhotoGallery({
  claimId,
  photos,
  canUpload,
  remaining,
  notes = {},
  audience = "claimant",
}: {
  claimId: string;
  photos: PhotoMeta[];
  canUpload: boolean;
  remaining: number;
  /** AI photo notes by photo id (D-34). Missing = still pending. */
  notes?: Record<number, PhotoNote | null>;
  audience?: "claimant" | "officer";
}) {
  return (
    <Card>
      <section aria-labelledby="photos-heading" className="space-y-3">
        <h2 id="photos-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Camera aria-hidden size={20} className="text-sea" /> Photos ({photos.length})
        </h2>
        {photos.length === 0 ? (
          <p className="text-muted">No photos yet.</p>
        ) : (
          <PhotoGrid claimId={claimId} photos={photos} initialNotes={notes} allAngles={PHOTO_ANGLES} audience={audience} showMissing={canUpload && remaining > 0} />
        )}
        {canUpload && remaining > 0 && <PhotoUploader claimId={claimId} remaining={remaining} />}
      </section>
    </Card>
  );
}
