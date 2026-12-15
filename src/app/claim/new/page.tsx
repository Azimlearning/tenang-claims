/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14, AI_JOURNAL.md#J-17, AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "../../../auth/session";
import { getStore } from "../../../db/store";
import { LINES, type Line } from "../../../core/types";
import { buildReportPins } from "../../../genui/plan";
import { getPlan } from "../../../genui/source";
import { pinnedFactsFor } from "../../../genui/explain";
import { toLocalInput } from "../../../components/claimant/format";
import { ReportFormProvider } from "../../../components/genui/reportForm";
import { ensureFormBlock } from "../../../components/genui/formBlock";
import { currentGenuiMode } from "../../../components/genui/mode";
import AdaptiveScreen from "../../../components/genui/AdaptiveScreen";
import { reportSituation } from "../../api/_lib/situation";

// Step 1 (D-29): choose the cover, vehicle or property. Step 2: the adaptive report screen for that cover.
// The plan is fetched server-side (no fetch to our own API), then rendered from its slots.
// AdaptiveScreen adds "Why this layout?" and the claimant's own "Adapt this screen" preview. The form provider
// sits OUTSIDE it, so answers survive a redesign (wizard ↔ express form).
export default async function NewClaimPage({ searchParams }: { searchParams: Promise<{ line?: string | string[] }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "claimant") redirect("/officer");

  const raw = (await searchParams).line;
  const picked = Array.isArray(raw) ? raw[0] : raw;
  if (!picked || !(LINES as readonly string[]).includes(picked)) return <CoverChooser />;
  const line = picked as Line;

  const pins = buildReportPins(line);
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
        <h1 className="text-3xl font-bold tracking-tight">{line === "property" ? "Report a home incident" : "Report an accident"}</h1>
        <p className="text-muted">Take your time. You will always see who is holding your claim.</p>
        <Link href="/claim/new" className="inline-block text-sm font-medium text-sea underline">Choose a different kind of claim</Link>
      </header>
      <ReportFormProvider defaultWhen={defaultWhen} line={line}>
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

function CoverChooser() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">What would you like to report?</h1>
        <p className="text-muted">Pick the one that fits. You can always come back here.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/claim/new?line=vehicle" className="block rounded-2xl border-2 border-line bg-card p-6 shadow-sm hover:border-sea">
          <span className="block text-xl font-bold">Vehicle</span>
          <span className="mt-2 block text-muted">Your car was hit, or it was stolen or broken into.</span>
        </Link>
        <Link href="/claim/new?line=property" className="block rounded-2xl border-2 border-line bg-card p-6 shadow-sm hover:border-sea">
          <span className="block text-xl font-bold">Property</span>
          <span className="mt-2 block text-muted">A break-in, a fire, a flood or a storm at your home.</span>
        </Link>
      </div>
    </div>
  );
}
