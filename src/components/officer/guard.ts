/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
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
