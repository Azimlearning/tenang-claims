/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-25
 * Human review: — — (pending)
 */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "../../../auth/session";
import { getStore } from "../../../db/store";
import { fmtPolicyDay, insuredLabel, planLabel } from "../../../core/policy";
import { coverLabels } from "../../../core/cover";
import { formatSen } from "../../../core/money";
import { Card } from "../../../components/ui/primitives";
import { t } from "../../../i18n/en";

// One dummy policy (D-39). A claimant sees only their own; an officer may view any.
export default async function PolicyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  const { id } = await params;
  const policy = getStore().getPolicy(id);
  if (!policy) notFound();
  if (user.role === "claimant" && policy.holderId !== user.id) notFound();

  const covers = coverLabels(policy.line, policy.coverIds ?? []);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <Link href="/policies" className="text-sm font-medium text-sea underline">My policies</Link>
        <h1 className="text-3xl font-bold tracking-tight">Policy {policy.policyNo}</h1>
        <p className="text-muted">{planLabel(policy.plan)}</p>
      </header>
      <Card className="space-y-4">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">Insured</dt><dd className="font-semibold">{insuredLabel(policy)}</dd></div>
          <div><dt className="text-sm text-muted">Period</dt><dd className="font-semibold">{fmtPolicyDay(policy.startsAt)} to {fmtPolicyDay(policy.endsAt)}</dd></div>
          <div><dt className="text-sm text-muted">Insured total</dt><dd className="text-2xl font-bold">{formatSen(policy.sumInsuredSen)}</dd></div>
          <div><dt className="text-sm text-muted">Monthly payment</dt><dd className="text-2xl font-bold">{formatSen(policy.monthlySen ?? 0)}</dd></div>
          <div><dt className="text-sm text-muted">Excess</dt><dd className="font-semibold">{formatSen(policy.excessSen)}</dd></div>
        </dl>
        <div>
          <h2 className="font-semibold">Covers you chose</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {covers.length ? covers.map((c) => <li key={c}>{c}</li>) : <li>Plan cover only</li>}
          </ul>
        </div>
        <p className="text-sm">{policy.addOns.includes("flood") ? t("policy.addOn.flood") : t("policy.addOns.none")}</p>
        <p className="text-sm text-muted">{t("policy.fake")}</p>
      </Card>
      <p>
        <Link href={`/claim/new?policy=${encodeURIComponent(policy.id)}`} className="font-medium text-sea underline">Report an incident under this policy</Link>
      </p>
    </div>
  );
}
