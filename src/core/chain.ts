/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
import { createHmac } from "node:crypto";

// Tamper-evident hash chain (D-24). Pure: no I/O. The key is passed in.
// row_hash = HMAC-SHA256(key, canonical([...fields, prevHash])). The canonical form is a JSON array,
// so field boundaries can't be faked by putting separators inside a value.

export const GENESIS = "GENESIS";
export const LEGACY = "LEGACY";

export type ChainField = string | null;

export function chainHash(key: string, fields: readonly ChainField[], prevHash: string): string {
  return createHmac("sha256", key).update(JSON.stringify([...fields, prevHash])).digest("hex");
}
