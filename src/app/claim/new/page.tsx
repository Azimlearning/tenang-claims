/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14, AI_JOURNAL.md#J-17, AI_JOURNAL.md#J-15, AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "../../../auth/session";
import { getStore } from "../../../db/store";
import { formatSen } from "../../../core/money";
import { fmtPolicyDay, insuredLabel, planLabel, policyStatus } from "../../../core/policy";
import type { Policy } from "../../../core/types";
import { buildReportPins } from "../../../genui/plan";
import { getPlan } from "../../../genui/source";
import { pinnedFactsFor } from "../../../genui/explain";
import { toLocalInput } from "../../../components/claimant/format";
import { ReportFormProvider } from "../../../components/genui/reportForm";
import { ensureFormBlock } from "../../../components/genui/formBlock";
import { currentGenuiMode } from "../../../components/genui/mode";
import AdaptiveScreen from "../../../components/genui/AdaptiveScreen";
import { t } from "../../../i18n/en";
import { reportSituation } from "../../api/_lib/situation";

// Step 1 (D-38): choose the policy the claim is about. Step 2: the adaptive report screen for that policy (its line, its plate or address).
// The plan is fetched server-side (no fetch to our own API), then rendered from its slots.
// AdaptiveScreen adds the claimant's own "Adapt this screen" preview. The form provider sits OUTSIDE it,
// so answers survive a redesign (wizard ↔ express form). An old `?line=` link has no policy, so it shows the chooser.
export default async function NewClaimPage({ searchParams }: { searchParams: Promise<{ policy?: string | string[] }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "claimant") redirect("/officer");

  const store = getStore();
  const now = store.clock().now();
  const policies = store.listPolicies(user.id); // only this claimant's own policies
  const raw = (await searchParams).policy;
  const picked = Array.isArray(raw) ? raw[0] : raw;
  if (!picked) return <PolicyChooser policies={policies} now={now} />;
  const policy = policies.find((p) => p.id === picked);
  if (!policy || policyStatus(policy, now) !== "active") return <PolicyChooser policies={policies} now={now} notice={t("policy.notChosen")} />;
  const line = policy.line;

  const pins = buildReportPins(line);
  const resolved = await getPlan({
    screen: "report",
    needs: user.needs,
    pins: { screen: "report", pins },
    mode: await currentGenuiMode(),
    situation: reportSituation(store, user.id, store.clock().now()), // night, first claim: facts from code
  });
  const plan = ensureFormBlock(resolved.plan, pins, user.needs);
  const defaultWhen = toLocalInput(store.clock().now());

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">{line === "property" ? "Report a home incident" : "Report an accident"}</h1>
        <p className="text-muted">Take your time. You will always see who is holding your claim.</p>
        <Link href="/claim/new" className="inline-block text-sm font-medium text-sea underline">{t("policy.chooser.change")}</Link>
      </header>
      <ReportFormProvider defaultWhen={defaultWhen} policy={policy}>
        <AdaptiveScreen
          screen="report"
          line={line}
          initial={{ ...resolved, plan }}
          needs={user.needs}
          facts={pinnedFactsFor({ screen: "report", pins })}
          reportPins={pins}
          canAdapt
        />
      </ReportFormProvider>
    </div>
  );
}

function PolicyChooser({ policies, now, notice }: { policies: Policy[]; now: Date; notice?: string }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">{t("policy.chooser.title")}</h1>
        <p className="text-muted">{t("policy.chooser.intro")}</p>
      </header>
      {notice && <p role="alert" className="rounded-xl border-2 border-coral bg-coral/10 p-3 font-medium">{notice}</p>}
      {policies.length === 0 ? (
        <p className="rounded-2xl border border-line bg-card p-5">{t("policy.chooser.none")}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {policies.map((p) => {
            const state = policyStatus(p, now);
            const body = (
              <>
                <span className="block text-sm font-semibold uppercase tracking-wide text-muted">{p.line === "property" ? "Home" : "Car"} · {p.policyNo}</span>
                <span className="mt-1 block text-xl font-bold">{planLabel(p.plan)}</span>
                <span className="mt-2 block break-words">{insuredLabel(p)}</span>
                <span className="mt-2 block text-sm text-muted">{fmtPolicyDay(p.startsAt)} to {fmtPolicyDay(p.endsAt)}</span>
                <span className="block text-sm text-muted">{t("policy.label.excess")}: {formatSen(p.excessSen)}</span>
                {state === "ended" && <span className="mt-2 block font-semibold">{t("policy.ended").replace("{date}", fmtPolicyDay(p.endsAt))}</span>}
                {state === "upcoming" && <span className="mt-2 block font-semibold">{t("policy.upcoming").replace("{date}", fmtPolicyDay(p.startsAt))}</span>}
              </>
            );
            return (
              <li key={p.id}>
                {state === "active" ? (
                  <Link href={`/claim/new?policy=${encodeURIComponent(p.id)}`} className="block h-full rounded-2xl border-2 border-line bg-card p-6 shadow-sm hover:border-sea focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea">
                    {body}
                  </Link>
                ) : (
                  <div aria-disabled="true" className="h-full rounded-2xl border-2 border-dashed border-line bg-card p-6 opacity-60">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
