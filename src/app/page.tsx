/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { getStore } from "../db/store";
import { currentUser } from "../auth/session";
import LoginForm from "../components/claimant/LoginForm";
import Nyu from "../components/mascot/Nyu";

// Landing + password sign-in (D-23). Demo accounts are listed by username; the demo password is in the README.
export default async function Home() {
  const [user, users] = [await currentUser(), getStore().listUsers()];
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <Nyu size={120} />
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Tenang</h1>
          <p className="text-lg text-muted">
            A calm way to report a car accident or a home incident: the screens adapt to you, and you always know who holds your claim and by when.
          </p>
        </div>
      </section>
      <section aria-labelledby="signin" className="mx-auto max-w-md space-y-4">
        <h2 id="signin" className="text-xl font-semibold">Sign in</h2>
        {user && <p className="text-sm text-muted">Signed in as {user.name}. Sign in as someone else to switch.</p>}
        <LoginForm />
        <div className="space-y-2 text-sm text-muted">
          <p className="font-medium text-ink">Demo accounts (fictional)</p>
          <ul className="grid gap-1">
            {users.map((u) => (
              <li key={u.id}>
                <code>{u.id}</code> · {u.name} · {u.role === "officer" ? "claims officer" : u.role === "manager" ? "claims manager" : "claimant"}
              </li>
            ))}
          </ul>
          <p>Password for all demo accounts: <code>demo1234</code></p>
        </div>
      </section>
    </div>
  );
}
