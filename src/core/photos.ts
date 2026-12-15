/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-16
 * Human review: — — (pending)
 */

// Claim photos (D-29). Pure checks: the bytes decide the type, never the file name or the browser's label.
export const PHOTO_LIMITS = { maxPerClaim: 6, maxBytes: 2 * 1024 * 1024 } as const;

export type PhotoMime = "image/jpeg" | "image/png" | "image/webp";

/** Read the file's magic bytes. Returns null for anything that is not a JPEG, PNG or WebP image. */
export function sniffImage(b: Uint8Array): PhotoMime | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return "image/png";
  if (
    b.length >= 12 &&
    String.fromCharCode(b[0], b[1], b[2], b[3]) === "RIFF" &&
    String.fromCharCode(b[8], b[9], b[10], b[11]) === "WEBP"
  )
    return "image/webp";
  return null;
}

export interface PhotoMeta {
  id: number;
  claimId: string;
  mime: PhotoMime;
  bytes: number;
  uploadedBy: string;
  at: string;
}

// ---------------------------------------------------------------- AI photo notes (D-33)

export type PhotoNoteSource = "openrouter" | "anthropic" | "mock" | "fallback";

/** What a vision model wrote about ONE photo. Descriptive only: never money, cover, liability or fault. */
export interface PhotoNote {
  /** At most two sentences about what is visible. */
  seen: string;
  /** Up to four short damage items. */
  damage: string[];
  looksLikeVehicle: boolean;
  /** Recommended angles the model thinks are still worth taking (ids from PHOTO_ANGLES). */
  suggestedAngles: string[];
  /** Recommended angles THIS photo already shows (ids from PHOTO_ANGLES). Code turns these into the claim's missing list. */
  anglesShown: string[];
  confidence: "low" | "medium" | "high";
  source: PhotoNoteSource;
  /** True when code dropped model text or the answer is shaky: a human should look. */
  needsReview: boolean;
}

/**
 * The "Still useful to add" list, made by CODE: every recommended angle minus the union of angles the notes say are shown.
 * Notes that say the photo is not a vehicle never count as covering an angle.
 */
export function missingAngles(notes: Array<PhotoNote | null | undefined>, allAngles: readonly string[]): string[] {
  const covered = new Set<string>();
  for (const n of notes) if (n && n.looksLikeVehicle) for (const a of n.anglesShown) covered.add(a);
  return allAngles.filter((a) => !covered.has(a));
}
