/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import Link from "next/link";
import { getStore } from "@/db/store";
import { buildPins } from "@/core/pins";
import { DEFAULT_NEEDS, type Needs } from "@/core/types";
import { getPlan } from "@/genui/source";
import type { ResolvedPlan } from "@/genui/plan";
import { Badge, Card, cx } from "@/components/ui/primitives";
import { currentGenuiMode } from "@/components/genui/mode";
import { ModeToggle } from "@/components/officer/ModeToggle";
import { PlanFrame } from "@/components/officer/PlanFrame";
import { requireSignedInPage } from "@/components/officer/guard";
import { compareFact, pinnedFacts, type Agreement } from "@/components/officer/compare";
import { fmtWhen } from "@/components/officer/format";

// The wow page: ONE claim, two sets of stated needs, two completely different screens, identical pinned facts.
// Everything is computed on the server from the store; the only client parts are the mode switch and the renderer's own widgets.

const NEED_LABEL: Record<keyof Needs, string> = { bigText: "Big text", oneStep: "One step at a time", pictures: "Show me pictures", hurry: "I'm in a hurry" };
const DEMO_FALLBACK: Record<string, Needs> = {
  "u-ahmad": { bigText: true, oneStep: true, pictures: true, hurry: false },
  "u-aina": { ...DEFAULT_NEEDS, hurry: true },
};

const AGREEMENT_TEXT: Record<Agreement, { text: string; ok: boolean }> = {
  same: { text: "✓ same for both personas", ok: true },
  "same-left-only": { text: "✓ same (only the left screen shows it)", ok: true },
  "same-right-only": { text: "✓ same (only the right screen shows it)", ok: true },
  different: { text: "✗ DIFFERENT — pins were not applied", ok: false },
  neither: { text: "Not shown on either screen", ok: true },
};

function Frame({ title, needs, resolved }: { title: string; needs: Needs; resolved: ResolvedPlan & { mode: string } }) {
  const active = (Object.keys(NEED_LABEL) as (keyof Needs)[]).filter((k) => needs[k]);
  return (
    <section aria-label={`${title}'s screen`} className="mx-auto w-full max-w-[390px] space-y-2">
      <header className="space-y-1">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="flex flex-wrap gap-1">
          {active.map((k) => (
            <Badge key={k} tone="sea">
              {NEED_LABEL[k]}
            </Badge>
          ))}
        </p>
        {resolved.fallbackReason && <p className="text-xs text-muted">Fell back to preset: {resolved.fallbackReason}</p>}
      </header>
      <div className="overflow-hidden rounded-[2rem] border-4 border-slate-800 bg-page shadow-lg dark:border-slate-600">
        <div className="mx-auto mt-2 h-1.5 w-16 rounded-full bg-slate-800 dark:bg-slate-600" aria-hidden="true" />
        <div className="min-h-[520px] p-3">
          <PlanFrame plan={resolved} needs={needs} />
        </div>
      </div>
    </section>
  );
}

export default async function ComparePage({ searchParams }: PageProps<"/demo/compare">) {
  await requireSignedInPage();
  const sp = await searchParams;
  const store = getStore();
  const now = store.clock().now();
  const all = store.listClaims();

  // Default: the most recent claim by Pakcik Ahmad (list is newest first), else TN-1004.
  const asked = typeof sp.claim === "string" ? store.getClaim(sp.claim) : null;
  const claim = asked ?? all.find((c) => c.claimantId === "u-ahmad") ?? store.getClaim("TN-1004") ?? all[0];
  if (!claim) return <p>No claims yet.</p>;

  const ahmad = store.getUser("u-ahmad");
  const aina = store.getUser("u-aina");
  const ahmadNeeds = ahmad?.needs ?? DEMO_FALLBACK["u-ahmad"];
  const ainaNeeds = aina?.needs ?? DEMO_FALLBACK["u-aina"];

  const history = store.getHistory(claim.id);
  const pins = buildPins(claim, history, now); // once; both screens get the same object
  const mode = await currentGenuiMode();
  const args = { screen: "track" as const, pins: { screen: "track" as const, pins }, mode, description: claim.description };
  const [left, right] = await Promise.all([getPlan({ ...args, needs: ahmadNeeds }), getPlan({ ...args, needs: ainaNeeds })]);

  const lf = pinnedFacts(left.plan);
  const rf = pinnedFacts(right.plan);
  const rows: { label: string; value: string; check: Agreement | "pins" }[] = [
    { label: "Status", value: pins.statusLabel, check: compareFact(lf, rf, "tracker") },
    { label: "Who holds it", value: pins.holder.label, check: compareFact(lf, rf, "holder") },
    ...pins.deadlines.map((d) => ({
      label: `Deadline: ${d.key === "police" ? "police report" : d.key === "kfk" ? "knock-for-knock notice" : "reply to officer"}`,
      value: `due ${fmtWhen(d.dueAt)} MYT · ${d.done ? "done" : d.countdown}`,
      check: compareFact(lf, rf, `deadline.${d.key}`),
    })),
    { label: "Repair estimate", value: pins.estimate, check: "pins" as const },
    { label: "Required documents", value: pins.requiredDocuments.join("; "), check: "pins" as const },
  ];
  const allSame = rows.every((r) => r.check === "pins" || AGREEMENT_TEXT[r.check].ok);

  return (
    <div className="w-full space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Same claim, two people</h1>
        <p className="text-sm text-muted">
          Claim <span className="font-mono font-semibold">{claim.id}</span> ({claim.claimantName}) shown with Pakcik Ahmad&apos;s needs on the left and Aina&apos;s on the right. The layout adapts to the person. The facts do not.
        </p>
        <nav aria-label="Pick a claim" className="flex flex-wrap gap-1 pt-1 text-xs">
          {all.map((c) => (
            <Link
              key={c.id}
              href={`/demo/compare?claim=${c.id}`}
              aria-current={c.id === claim.id ? "page" : undefined}
              className={cx("rounded-lg border border-line px-2 py-1 font-mono", c.id === claim.id && "border-sea bg-sea text-white")}
            >
              {c.id}
            </Link>
          ))}
        </nav>
      </div>

      <Card className="p-3">
        <ModeToggle mode={mode} />
        <p className="mt-1 text-xs text-muted">
          &ldquo;Rogue&rdquo; replays a recorded bad AI answer that invents a number. The number guard blocks it and the preset plan is shown instead.
        </p>
      </Card>

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <Frame title="Pakcik Ahmad" needs={ahmadNeeds} resolved={left} />
        <Frame title="Aina" needs={ainaNeeds} resolved={right} />
      </div>

      <Card>
        <h2 className="mb-1 text-base font-semibold">Pinned facts (identical for both)</h2>
        <p className="mb-3 text-sm text-muted">Built once from the claim. The check compares the pinned values in the two resolved screens.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-1 pr-3 font-semibold">Fact</th>
                <th className="py-1 pr-3 font-semibold">Value</th>
                <th className="py-1 font-semibold">Check</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.label} className="align-top">
                  <th scope="row" className="py-2 pr-3 font-medium">{r.label}</th>
                  <td className="py-2 pr-3">{r.value}</td>
                  <td className={cx("py-2", r.check !== "pins" && !AGREEMENT_TEXT[r.check].ok ? "font-semibold text-red-700 dark:text-red-300" : "text-muted")}>
                    {r.check === "pins" ? "✓ same source (not placed in a block)" : AGREEMENT_TEXT[r.check].text}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={cx("mt-3 text-sm font-semibold", allSame ? "text-success" : "text-red-700 dark:text-red-300")}>
          {allSame ? "✓ Every pinned fact is the same on both screens." : "✗ A pinned fact differs between the two screens."}
        </p>
      </Card>
    </div>
  );
}
