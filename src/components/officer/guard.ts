/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import { redirect } from "next/navigation";
import { currentUser } from "../../auth/session";
import type { User } from "../../core/types";

// Page-level guard for Server Components. (The API routes do their own role checks; this only decides who sees the page.)

export async function requireOfficerPage(): Promise<User> {
  const u = await currentUser();
  if (u?.role === "manager") redirect("/manager"); // a manager has their own home
  if (!u || u.role !== "officer") redirect("/");
  return u;
}

export async function requireSignedInPage(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/");
  return u;
}

/** Officers and managers (staff). A claimant goes back to their own claims: staff pages show other people's claims. */
export async function requireStaffPage(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/");
  if (u.role !== "officer" && u.role !== "manager") redirect("/claims");
  return u;
}
