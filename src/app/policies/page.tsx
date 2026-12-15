/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "../../auth/session";
import { getStore } from "../../db/store";
import { PRODUCTS, coverLabels } from "../../core/policy";
import { formatSen } from "../../core/money";
import { fmtDate } from "../../components/claimant/format";
import { Badge, Card, cx } from "../../components/ui/primitives";

// The claimant's own dummy policies (D-31).
export default async function PoliciesPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "claimant") redirect("/officer");
  const policies = getStore().listPoliciesFor(user.id);

  return (
    <div className={cx("mx-auto max-w-3xl space-y-6", user.needs.bigText && "text-scale-large")}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">My policies</h1>
        <Link href="/policy/buy" className="inline-flex items-center rounded-xl bg-sea px-5 py-3 font-semibold text-white hover:bg-sea-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea">
          Buy policy
        </Link>
      </header>
      {policies.length === 0 ? (
        <Card><p>You have no policies yet. Use &ldquo;Buy policy&rdquo; to get one.</p></Card>
      ) : (
        <ul className="space-y-3">
          {policies.map((p) => (
            <li key={p.id}>
              <Link href={`/policies/${p.id}`} className="block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea">
                <Card className="space-y-2 transition hover:border-sea">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{p.id}</span>
                    <Badge tone="success">Active</Badge>
                    <span className="ml-auto text-sm text-muted">Started {fmtDate(p.startsAt)}</span>
                  </div>
                  <p>{PRODUCTS[p.line].title}: insured {formatSen(p.sumInsuredSen)} · {formatSen(p.monthlySen)} a month</p>
                  <p className="text-sm text-muted">{coverLabels(p.line, p.coverIds).join(", ") || "Base cover only"}</p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
