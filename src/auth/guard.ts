/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending)
 */
import type { Claim, User } from "../core/types";
import type { Role } from "../core/status";
import { currentUser } from "./session";

// Called in EVERY route handler (D-11). Throwing HttpError keeps handlers short; see apiHandler() in ../server/http.ts.

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, "Please sign in first.");
  return u;
}

export async function requireRole(role: Role): Promise<User> {
  const u = await requireUser();
  if (u.role !== role) throw new HttpError(403, `Only a ${role} can do this.`);
  return u;
}

/** Pure check, unit-testable: officers and managers see every claim; a claimant sees only their own. */
export function canRead(user: Pick<User, "id" | "role">, claim: Pick<Claim, "claimantId">): boolean {
  return user.role === "officer" || user.role === "manager" || claim.claimantId === user.id;
}

export function requireOwnerOrOfficer(user: User, claim: Claim | null): Claim {
  // 404 if missing; 403 if it belongs to someone else (docs/BRIEF.md §12 asks for 403 here).
  if (!claim || !canRead(user, claim)) throw new HttpError(claim ? 403 : 404, claim ? "This is not your claim." : "Claim not found.");
  return claim;
}
