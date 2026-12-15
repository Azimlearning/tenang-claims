/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { redirect } from "next/navigation";
import { currentUser } from "../../../auth/session";
import NeedsPicker from "../../../components/claimant/NeedsPicker";

export default async function NeedsPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "claimant") redirect("/officer");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">How should Tenang look for you?</h1>
        <p className="text-muted">
          Your screens adapt to what you choose; the facts never change. Deadlines, status, money and warnings are the same for everyone.
          We never guess from your age. You can change this any time.
        </p>
      </header>
      <NeedsPicker initial={user.needs} />
    </div>
  );
}
