/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-16
 * Human review: — — (pending)
 */

// Browser-side photo helpers (D-36): shrink a phone photo before upload, then POST it to the claim.
// Shrinking keeps uploads small on a weak roadside signal and drops the original's metadata (e.g. GPS).

const MAX_SIDE = 1600;
const QUALITY = 0.82;

export async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("no canvas");
  g.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", QUALITY));
  if (!blob) throw new Error("could not encode");
  return blob;
}

/** Upload one photo. Returns null on success, or the server's message. */
export async function uploadPhoto(claimId: string, photo: Blob): Promise<string | null> {
  const body = new FormData();
  body.append("photo", photo, "photo.jpg");
  try {
    const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/photos`, { method: "POST", body });
    if (res.ok) return null;
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return data.error ?? `Upload failed (${res.status}).`;
  } catch {
    return "We could not reach the server.";
  }
}
