/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import Link from "next/link";
import { currentUser } from "../../auth/session";
import { currentGenuiMode } from "../genui/mode";
import Nyu from "../mascot/Nyu";
import NotificationBell from "./NotificationBell";
import { GenuiModeToggle, SignOutButton } from "./HeaderControls";
import ThemeToggleServer from "./ThemeToggleServer";

// Slim header (server component): wordmark, who is signed in, role links, sign out, dev toggle.

const LINKS = {
  claimant: [
    { href: "/claims", label: "My claims" },
    { href: "/claim/new", label: "Report" },
    { href: "/me/needs", label: "My needs" },
  ],
  officer: [
    { href: "/officer", label: "Queue" },
    { href: "/officer/dashboard", label: "Dashboard" },
    { href: "/demo/compare", label: "Compare" },
  ],
  manager: [{ href: "/manager", label: "Team" }],
} as const;

export default async function Header() {
  const user = await currentUser();
  const mode = user ? await currentGenuiMode() : null;
  const links = user ? LINKS[user.role] : [];
  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">
          {/* Nyu never appears on officer or manager screens (brief §7) */}
          {(!user || user.role === "claimant") && <Nyu size={32} />}
          <span className="text-lg font-bold tracking-tight text-sea">Tenang</span>
        </Link>
        {links.length > 0 && (
          <nav aria-label="Main" className="flex flex-wrap gap-x-4 gap-y-1">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-md py-1 text-sm font-medium text-ink underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">
                {l.label}
              </Link>
            ))}
          </nav>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2">
          <ThemeToggleServer />
          {user?.role === "claimant" && <NotificationBell />}
          {/* Demo switch for staff only; claimants always get live AI layouts */}
          {user && user.role !== "claimant" && mode && <GenuiModeToggle mode={mode} />}
          {user ? (
            <>
              <span className="text-sm">
                <span className="font-semibold">{user.name}</span> <span className="text-muted">· {user.role}</span>
              </span>
              <SignOutButton />
            </>
          ) : (
            <span className="text-sm text-muted">Not signed in</span>
          )}
        </div>
      </div>
    </header>
  );
}
