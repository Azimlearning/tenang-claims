/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { cookies } from "next/headers";
import { GENUI_MODES, defaultMode, type GenuiMode } from "../../genui/source";
import { currentUser } from "../../auth/session";

// The GenUI mode for this request: the dev-toggle cookie if it is valid, else GENUI_MODE / "preset".
export const GENUI_MODE_COOKIE = "tenang_genui_mode";

export async function currentGenuiMode(): Promise<GenuiMode> {
  // The demo switch is for staff (officer, manager). A claimant always gets the default (live AI when keys exist).
  const user = await currentUser();
  if (!user || user.role === "claimant") return defaultMode();
  const v = (await cookies()).get(GENUI_MODE_COOKIE)?.value;
  return (GENUI_MODES as readonly string[]).includes(v ?? "") ? (v as GenuiMode) : defaultMode();
}
