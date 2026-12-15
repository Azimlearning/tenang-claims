/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "../../../auth/session";
import { getStore } from "../../../db/store";
import { PRODUCTS, coverLabels } from "../../../core/policy";
import { formatSen } from "../../../core/money";
import { fmtDate } from "../../../components/claimant/format";
import { Badge, Card } from "../../../components/ui/primitives";
import { t } from "../../../i18n/en";

// One dummy policy (D-31). A claimant sees only their own; an officer may view any.
export default async function PolicyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  const { id } = await params;
  const policy = getStore().getPolicy(id);
  if (!policy) notFound();
  if (user.role === "claimant" && policy.claimantId !== user.id) notFound();

  const product = PRODUCTS[policy.line];
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <Link href="/policies" className="text-sm font-medium text-sea underline">My policies</Link>
        <h1 className="text-3xl font-bold tracking-tight">Policy {policy.id}</h1>
        <p className="text-muted">{product.title}</p>
      </header>
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="success">Active</Badge>
          <span className="ml-auto text-sm text-muted">Started {fmtDate(policy.startsAt)}</span>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">Insured total</dt><dd className="text-2xl font-bold">{formatSen(policy.sumInsuredSen)}</dd></div>
          <div><dt className="text-sm text-muted">Monthly payment</dt><dd className="text-2xl font-bold">{formatSen(policy.monthlySen)}</dd></div>
        </dl>
        <div>
          <h2 className="font-semibold">Covers</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>{product.base.label}</li>
            {coverLabels(policy.line, policy.coverIds).map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>
        <p className="text-sm text-muted">{t("policy.fake")}</p>
      </Card>
      <p>
        <Link href="/claim/new" className="font-medium text-sea underline">Report an incident under this policy</Link>
      </p>
    </div>
  );
}
