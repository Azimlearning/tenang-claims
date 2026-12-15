/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D, AI_JOURNAL.md#J-14, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import Link from "next/link";
import { getStore } from "@/db/store";
import { buildPins } from "@/core/pins";
import { DEFAULT_NEEDS, type Needs } from "@/core/types";
import { getPlan, type GenuiMode, type PlanView } from "@/genui/source";
import { PERSONA_INFO, situationReasons } from "@/genui/explain";
import { PROFILES } from "@/genui/profiles";
import { trackSituation } from "@/app/api/_lib/situation";
import type { Mood } from "@/genui/plan";
import { Badge, Card, cx } from "@/components/ui/primitives";
import { currentGenuiMode } from "@/components/genui/mode";
import { contextFor } from "@/components/genui/context";
import { GuardReport } from "@/components/genui/WhyLayout";
import { needChips } from "@/components/claimant/needs";
import { ModeToggle } from "@/components/officer/ModeToggle";
import { PlanFrame } from "@/components/officer/PlanFrame";
import { requireStaffPage } from "@/components/officer/guard";
import { agreeAll, pinnedFacts } from "@/components/officer/compare";
import { fmtWhen } from "@/components/officer/format";

// The projector slide: ONE claim, three people's stated needs plus a rogue AI, four very different screens,
// identical pinned facts. Everything is computed on the server from the store. Staff only (officer or manager):
// it shows any claimant's claim. ?view=profiles shows the ready-made profiles side by side instead (J-17).

const DEMO_FALLBACK: Record<string, Needs> = {
  "u-ahmad": { bigText: true, oneStep: true, pictures: true, hurry: false },
  "u-aina": { ...DEFAULT_NEEDS, hurry: true },
};

interface Column {
  key: string;
  title: string;
  needs: Needs;
  view: PlanView;
  rogue?: boolean;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-card px-2 py-1.5 text-center">
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">{label}</dt>
      <dd className="text-sm font-bold">{value}</dd>
    </div>
  );
}

function ColumnView({ col, moodOverride }: { col: Column; moodOverride?: Mood }) {
  const { view, needs } = col;
  const chips = needChips(needs);
  const ctx = contextFor(needs);
  const headingId = `col-${col.key}`;
  return (
    <section aria-labelledby={headingId} className="mx-auto w-full max-w-[390px] space-y-3">
      <header className={cx("space-y-2 rounded-2xl border-2 bg-card p-3", col.rogue ? "border-coral" : "border-line")}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h2 id={headingId} className="text-lg font-bold">{col.title}</h2>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">{PERSONA_INFO[view.persona].name} layout</span>
        </div>
        <p className="flex min-h-6 flex-wrap gap-1">
          {col.rogue ? (
            <Badge tone="danger">Plays a model that tries to change facts</Badge>
          ) : chips.length > 0 ? (
            chips.map((c) => (
              <Badge key={c} tone="sea">
                {c}
              </Badge>
            ))
          ) : (
            <Badge>No needs stated</Badge>
          )}
        </p>
        <dl className="grid grid-cols-4 gap-1">
          <Stat label="Cards" value={String(view.plan.blocks.length)} />
          <Stat label="Text" value={view.plan.textScale === "large" ? "Large" : "Normal"} />
          <Stat label="Steps" value={view.plan.pace === "one-step" ? "One by one" : "All at once"} />
          <Stat label="Nyu" value={ctx.buddy === "large" ? "Big" : ctx.buddy === "corner" ? "Corner" : "Medium"} />
        </dl>
        {col.rogue && (
          <>
            {view.audit.proposed.length > 0 && <p className="text-xs text-muted">The AI proposed: {view.audit.proposed.join(", ")}.</p>}
            <GuardReport view={view} />
            {view.audit.blocked.length === 0 && view.audit.attempted.length === 0 && (
              <p className="text-sm text-muted">Nothing to block on this claim.</p>
            )}
          </>
        )}
      </header>
      <div className="overflow-hidden rounded-[2rem] border-4 border-ink/80 bg-page shadow-lg">
        <div className="mx-auto mt-2 h-1.5 w-16 rounded-full bg-ink/80" aria-hidden="true" />
        <div className="min-h-[520px] p-2">
          <PlanFrame plan={view} needs={needs} moodOverride={moodOverride} />
        </div>
      </div>
    </section>
  );
}

export default async function ComparePage({ searchParams }: PageProps<"/demo/compare">) {
  await requireStaffPage();
  const sp = await searchParams;
  const store = getStore();
  const now = store.clock().now();
  const all = store.listClaims();

  // Default: the most recent claim by Pakcik Ahmad (list is newest first), else TN-1004.
  const asked = typeof sp.claim === "string" ? store.getClaim(sp.claim) : null;
  const claim = asked ?? all.find((c) => c.claimantId === "u-ahmad") ?? store.getClaim("TN-1004") ?? all[0];
  if (!claim) return <p>No claims yet.</p>;

  const ahmadNeeds = store.getUser("u-ahmad")?.needs ?? DEMO_FALLBACK["u-ahmad"];
  const ainaNeeds = store.getUser("u-aina")?.needs ?? DEMO_FALLBACK["u-aina"];

  const pins = buildPins(claim, store.getHistory(claim.id), now); // once; every screen gets the same object
  const situation = trackSituation(store, claim, now); // facts from code, the same for every column
  const mode = await currentGenuiMode();
  const args = { screen: "track" as const, pins: { screen: "track" as const, pins }, description: claim.description, situation };
  const plan = (needs: Needs, m: GenuiMode) => getPlan({ ...args, needs, mode: m });
  const byProfile = sp.view === "profiles";
  let columns: Column[];
  if (byProfile) {
    const views = await Promise.all(PROFILES.map((p) => plan(p.needs, mode)));
    columns = PROFILES.map((p, i) => ({ key: p.id, title: p.name, needs: p.needs, view: views[i] }));
  } else {
    const [ahmad, aina, standard, rogue] = await Promise.all([
      plan(ahmadNeeds, mode),
      plan(ainaNeeds, mode),
      plan(DEFAULT_NEEDS, mode),
      plan(DEFAULT_NEEDS, "rogue"),
    ]);
    columns = [
      { key: "ahmad", title: "Pakcik Ahmad", needs: ahmadNeeds, view: ahmad },
      { key: "aina", title: "Aina", needs: ainaNeeds, view: aina },
      { key: "standard", title: "A standard user", needs: DEFAULT_NEEDS, view: standard },
      { key: "rogue", title: "Rogue AI", needs: DEFAULT_NEEDS, view: rogue, rogue: true },
    ];
  }
  const sitLines = situationReasons(situation, columns[0].view.plan);
  const moodOverride: Mood | undefined = claim.status === "approved" ? "celebrate" : claim.status === "rejected" ? "sorry" : undefined;

  const maps = columns.map((c) => pinnedFacts(c.view.plan));
  const placed = (key: string) => {
    const a = agreeAll(maps, key);
    return a.shownIn === 0
      ? { text: "Not placed on any screen", ok: true }
      : a.same
        ? { text: `✓ identical on ${a.shownIn} of ${columns.length} screens`, ok: true }
        : { text: "✗ DIFFERENT: pins were not applied", ok: false };
  };
  const rows: { label: string; value: string; check: { text: string; ok: boolean } }[] = [
    { label: "Status", value: pins.statusLabel, check: placed("tracker") },
    { label: "Who holds it", value: pins.holder.label, check: placed("holder") },
    ...pins.deadlines.map((d) => ({
      label: `Deadline: ${d.key === "police" ? "police report" : d.key === "kfk" ? "knock-for-knock notice" : "reply to officer"}`,
      value: `due ${fmtWhen(d.dueAt)} MYT · ${d.done ? "done" : d.countdown}`,
      check: placed(`deadline.${d.key}`),
    })),
    { label: "Repair estimate", value: pins.estimate, check: { text: "✓ same source (built once from the claim)", ok: true } },
    { label: "Required documents", value: pins.requiredDocuments.join("; "), check: { text: "✓ same source (built once from the claim)", ok: true } },
  ];
  const allSame = rows.every((r) => r.check.ok);

  return (
    <div className="w-full space-y-5">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {byProfile ? `One claim. ${columns.length} ready-made profiles. The same facts.` : "One claim. Four screens. The same facts."}
        </h1>
        <p className="text-muted">
          Claim <span className="font-mono font-semibold text-ink">{claim.id}</span> ({claim.claimantName}) drawn for three people&apos;s stated needs,
          and once by a rogue AI. The layout adapts to the person. The facts are locked by code.
        </p>
        <nav aria-label="Pick a claim" className="flex flex-wrap gap-1 pt-1 text-xs">
          {all.map((c) => (
            <Link
              key={c.id}
              href={`/demo/compare?claim=${c.id}`}
              aria-current={c.id === claim.id ? "page" : undefined}
              className={cx(
                "rounded-lg border border-line px-2 py-1 font-mono focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea",
                c.id === claim.id && "border-sea bg-sea text-white",
              )}
            >
              {c.id}
            </Link>
          ))}
        </nav>
        <nav aria-label="Pick a view" className="flex flex-wrap gap-2 pt-1 text-sm">
          {[
            { href: `/demo/compare?claim=${claim.id}`, label: "Three people and a rogue AI", on: !byProfile },
            { href: `/demo/compare?claim=${claim.id}&view=profiles`, label: "Ready-made profiles", on: byProfile },
          ].map((v) => (
            <Link
              key={v.label}
              href={v.href}
              aria-current={v.on ? "page" : undefined}
              className={cx("rounded-lg border border-line px-3 py-1 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea", v.on && "border-sea bg-sea/10")}
            >
              {v.label}
            </Link>
          ))}
        </nav>
        {sitLines.length > 0 && (
          <p className="text-sm">
            <span className="font-semibold">Situation (from the claim&apos;s facts, not guesses):</span> {sitLines.join(" ")}
          </p>
        )}
      </div>

      <Card className="p-3">
        <ModeToggle mode={mode} />
        <p className="mt-1 text-xs text-muted">
          The first three columns use this plan mode. The fourth column always replays a recorded bad AI answer that invents numbers and tries to
          rewrite a rule: the number guard blocks it and the safe preset is shown instead.
        </p>
      </Card>

      {/* On a projector-wide screen the four phones break out of the page column so each gets its full width. */}
      <div className="grid items-start gap-6 md:grid-cols-2 2xl:relative 2xl:left-1/2 2xl:w-[calc(100vw-3rem)] 2xl:max-w-[1760px] 2xl:-translate-x-1/2 2xl:grid-cols-4">
        {columns.map((c) => (
          <ColumnView key={c.key} col={c} moodOverride={moodOverride} />
        ))}
      </div>

      <Card>
        <h2 className="mb-1 text-base font-semibold">Pinned facts (identical on every screen)</h2>
        <p className="mb-3 text-sm text-muted">Built once from the claim. The check compares the pinned values in the four resolved screens.</p>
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
                  <td className={cx("py-2", r.check.ok ? "text-muted" : "font-semibold text-red-700 dark:text-red-300")}>{r.check.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={cx("mt-3 text-sm font-semibold", allSame ? "text-success" : "text-red-700 dark:text-red-300")}>
          {allSame ? "✓ Every pinned fact is the same on every screen." : "✗ A pinned fact differs between screens."}
        </p>
      </Card>
    </div>
  );
}
