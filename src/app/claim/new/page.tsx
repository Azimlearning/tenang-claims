/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { redirect } from "next/navigation";
import { currentUser } from "../../../auth/session";
import { getStore } from "../../../db/store";
import { buildReportPins } from "../../../genui/plan";
import { getPlan } from "../../../genui/source";
import { pinnedFactsFor } from "../../../genui/explain";
import { toLocalInput } from "../../../components/claimant/format";
import { ReportFormProvider } from "../../../components/genui/reportForm";
import { ensureFormBlock } from "../../../components/genui/formBlock";
import { currentGenuiMode } from "../../../components/genui/mode";
import AdaptiveScreen from "../../../components/genui/AdaptiveScreen";
import { reportSituation } from "../../api/_lib/situation";

// Adaptive report screen. The plan is fetched server-side (no fetch to our own API), then rendered from its slots.
// AdaptiveScreen adds "Why this layout?" and the claimant's own "Adapt this screen" preview. The form provider
// sits OUTSIDE it, so answers survive a redesign (wizard ↔ express form).
export default async function NewClaimPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "claimant") redirect("/officer");

  const pins = buildReportPins();
  const store = getStore();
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
        <h1 className="text-3xl font-bold tracking-tight">Report an accident</h1>
        <p className="text-muted">Take your time. You will always see who is holding your claim.</p>
      </header>
      <ReportFormProvider defaultWhen={defaultWhen}>
        <AdaptiveScreen
          screen="report"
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
