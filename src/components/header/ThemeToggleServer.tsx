/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-13
 * Human review: — — (pending)
 */
import { cookies } from "next/headers";
import { ThemeToggle } from "./HeaderControls";
import { THEME_COOKIE } from "./theme";

// Server wrapper: reads the saved theme so the button's first paint matches the <html> class (no flash).
export default async function ThemeToggleServer() {
  const dark = (await cookies()).get(THEME_COOKIE)?.value === "dark";
  return <ThemeToggle initialDark={dark} />;
}
