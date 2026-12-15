/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "../../auth/session";
import { getStore } from "../../db/store";
import { STATUS_LABEL } from "../../core/status";
import { holderFor } from "../../core/holder";
import { INCIDENT_LABEL } from "../../core/types";
import { fmtDate } from "../../components/claimant/format";
import { Badge, Card, STATUS_TONE, cx } from "../../components/ui/primitives";

// The claimant's own claims.
export default async function ClaimsPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "claimant") redirect("/officer");
  const claims = getStore().listClaimsFor(user.id);
  const link = "rounded-lg font-medium text-sea underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea";

  return (
    <div className={cx("mx-auto max-w-3xl space-y-6", user.needs.bigText && "text-scale-large")}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">My claims</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/policy/buy" className="inline-flex items-center rounded-xl border-2 border-sea px-4 py-3 font-semibold text-sea hover:bg-sea/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea">
            Buy policy
          </Link>
          <Link href="/policies" className="inline-flex items-center rounded-xl border-2 border-sea px-4 py-3 font-semibold text-sea hover:bg-sea/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea">
            My policies
          </Link>
          <Link href="/claim/new" className="inline-flex items-center rounded-xl bg-sea px-5 py-3 font-semibold text-white hover:bg-sea-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea">
            Report an accident
          </Link>
        </div>
      </header>
      {claims.length === 0 ? (
        <Card><p>You have no claims yet. If something has happened, use &ldquo;Report an accident&rdquo;.</p></Card>
      ) : (
        <ul className="space-y-3">
          {claims.map((c) => (
            <li key={c.id}>
              <Link href={`/claim/${c.id}`} className="block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea">
                <Card className="space-y-2 transition hover:border-sea">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{c.id}</span>
                    <Badge tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Badge>
                    <span className="ml-auto text-sm text-muted">Reported {fmtDate(c.createdAt)}</span>
                  </div>
                  <p>{INCIDENT_LABEL[c.what]} · {c.location}</p>
                  <p className="font-medium">{holderFor(c.status, c.assigneeName).label}</p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p><Link href="/me/needs" className={link}>Change how Tenang looks for me</Link></p>
    </div>
  );
}
