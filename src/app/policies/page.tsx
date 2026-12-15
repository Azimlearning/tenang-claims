/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-25
 * Human review: — — (pending)
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "../../auth/session";
import { getStore } from "../../db/store";
import { fmtPolicyDay, planLabel, policyStatus } from "../../core/policy";
import { coverLabels } from "../../core/cover";
import { formatSen } from "../../core/money";
import { Card, cx } from "../../components/ui/primitives";

// The claimant's own dummy policies (D-39).
export default async function PoliciesPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "claimant") redirect("/officer");
  const store = getStore();
  const now = store.clock().now();
  const policies = store.listPolicies(user.id);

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
                    <span className="font-bold">{p.policyNo}</span>
                    <span className="text-sm font-semibold capitalize">{policyStatus(p, now)}</span>
                    <span className="ml-auto text-sm text-muted">{fmtPolicyDay(p.startsAt)} to {fmtPolicyDay(p.endsAt)}</span>
                  </div>
                  <p>{planLabel(p.plan)}: insured {formatSen(p.sumInsuredSen)}</p>
                  <p className="text-sm text-muted">{coverLabels(p.line, p.coverIds ?? []).join(", ") || "Plan cover only"}</p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
