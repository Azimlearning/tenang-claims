/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { getStore } from "../db/store";
import { currentUser } from "../auth/session";
import SignInPicker from "../components/claimant/SignInPicker";
import { needChips } from "../components/claimant/needs";
import Nyu from "../components/mascot/Nyu";

// Landing + demo sign-in picker. Pick a seeded user to see their screens.
export default async function Home() {
  const [user, users] = [await currentUser(), getStore().listUsers()];
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Nyu size={120} />
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Tenang</h1>
          <p className="text-lg text-muted">
            A calm way to report a car accident: the screens adapt to you, and you always know who holds your claim and by when.
          </p>
        </div>
      </section>
      <section aria-labelledby="pick" className="space-y-4">
        <h2 id="pick" className="text-xl font-semibold">Who is using Tenang today?</h2>
        {user && <p className="text-sm text-muted">Signed in as {user.name}. Pick someone else to switch.</p>}
        <SignInPicker users={users.map((u) => ({ id: u.id, name: u.name, role: u.role, chips: needChips(u.needs) }))} />
      </section>
    </div>
  );
}
