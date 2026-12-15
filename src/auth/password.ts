/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Password storage for D-23. scrypt from node:crypto (no new dependency). Only the salted hash is stored.
// Format: scrypt$<saltHex>$<keyHex>

const KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, KEYLEN);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[1], "hex");
  const expected = Buffer.from(parts[2], "hex");
  if (expected.length !== KEYLEN) return false;
  const key = scryptSync(password, salt, KEYLEN);
  return timingSafeEqual(key, expected);
}
