/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
import { redirect } from "next/navigation";
import { currentUser } from "../../auth/session";
import type { User } from "../../core/types";

// Page-level guards for Server Components (the API routes do their own role checks).

/** Manager only. Anyone else goes back to the sign-in page, like the officer pages do. */
export async function requireManagerPage(): Promise<User> {
  const u = await currentUser();
  if (!u || u.role !== "manager") redirect("/");
  return u;
}

/** An officer or a manager (the shared read-only claim view). */
export async function requireStaffPage(): Promise<User> {
  const u = await currentUser();
  if (!u || (u.role !== "officer" && u.role !== "manager")) redirect("/");
  return u;
}
