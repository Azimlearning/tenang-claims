/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import { redirect } from "next/navigation";
import { currentUser } from "../../../auth/session";
import { getStore } from "../../../db/store";
import { buildReportPins } from "../../../genui/plan";
import { getPlan } from "../../../genui/source";
import { toLocalInput } from "../../../components/claimant/format";
import { ReportFormProvider } from "../../../components/genui/reportForm";
import { ensureFormBlock } from "../../../components/genui/formBlock";
import { currentGenuiMode } from "../../../components/genui/mode";
import GenuiRenderer, { contextFor } from "../../../components/genui/renderer";
import { cx } from "../../../components/ui/primitives";

// Adaptive report screen. The plan is fetched server-side (no fetch to our own API), then rendered from its slots.
export default async function NewClaimPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "claimant") redirect("/officer");

  const pins = buildReportPins();
  const resolved = await getPlan({
    screen: "report",
    needs: user.needs,
    pins: { screen: "report", pins },
    mode: await currentGenuiMode(),
  });
  const plan = ensureFormBlock(resolved.plan, pins, user.needs);
  const defaultWhen = toLocalInput(getStore().clock().now());

  return (
    <div className={cx("mx-auto max-w-3xl space-y-6", plan.textScale === "large" && "text-scale-large")}>
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Report an accident</h1>
        <p className="text-muted">Take your time. You will always see who is holding your claim.</p>
      </header>
      <ReportFormProvider defaultWhen={defaultWhen}>
        <GenuiRenderer resolved={{ ...resolved, plan }} ctx={contextFor(user.needs)} />
      </ReportFormProvider>
    </div>
  );
}
