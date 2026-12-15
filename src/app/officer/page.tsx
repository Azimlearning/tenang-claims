/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import Link from "next/link";
import { getStore } from "@/db/store";
import { INCIDENT_LABEL } from "@/core/types";
import { STATUS_LABEL } from "@/core/status";
import { Badge, STATUS_TONE, cx } from "@/components/ui/primitives";
import { requireOfficerPage } from "@/components/officer/guard";
import { fmtAgo } from "@/components/officer/format";
import { buildQueue, isClosed, type QueueRow } from "@/components/officer/queue";

// Officer queue: dense, urgency-sorted, deterministic. Not adaptive (no needs, no Nyu).
// The AI hint is shown on its own muted line and never feeds the score or the sort (D-09).

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unassigned", label: "Unassigned" },
  { key: "mine", label: "Mine" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

const COLS = "lg:grid-cols-[3.5rem_4.5rem_minmax(0,1.1fr)_minmax(0,1.9fr)_6.5rem_7.5rem_7rem_6.5rem]";
const GRID = `grid grid-cols-[3.5rem_1fr] gap-x-3 gap-y-1 ${COLS}`;
const CELL = "col-start-2 lg:col-start-auto min-w-0";

function Row({ r, now }: { r: QueueRow; now: Date }) {
  const { claim: c, urgency, holder } = r;
  const hint = c.aiHint;
  const holderText = holder.kind === "officer" ? "Officer" : holder.kind === "you" ? "Claimant" : "Nobody";
  return (
    <li>
      <Link
        href={`/officer/claim/${c.id}`}
        className={cx(GRID, "items-start px-3 py-2.5 text-sm hover:bg-sand/30 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sea")}
      >
        <span
          className={cx(
            "inline-flex h-9 w-12 items-center justify-center rounded-lg font-mono text-base font-bold",
            r.closed ? "text-muted" : urgency.score >= 50 ? "bg-coral text-white" : "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100",
          )}
          title={r.closed ? "Closed claims are not scored" : `Urgency score ${urgency.score}`}
        >
          {r.closed ? "—" : urgency.score}
        </span>
        <span className="font-mono font-semibold text-sea">{c.id}</span>
        <span className={CELL}>
          <span className="block truncate font-medium">{c.claimantName}</span>
          <span className="block truncate text-muted">{INCIDENT_LABEL[c.what]}</span>
        </span>
        <span className={cx(CELL, "space-y-1")}>
          <span className="flex flex-wrap gap-1">
            {!r.closed &&
              urgency.reasons.map((x) => (
                <Badge key={x.code} tone="neutral" className="font-medium">
                  +{x.points} {x.label}
                </Badge>
              ))}
            {c.keywordHits.map((k) => (
              <span key={k} className="rounded-full border border-line px-2 py-0.5 text-xs text-muted" title="Keyword safety net matched the description">
                keyword: {k}
              </span>
            ))}
            {c.duplicateOf && (
              <Badge tone="warning" className="font-medium">
                Possible duplicate of {c.duplicateOf}
              </Badge>
            )}
          </span>
          {hint && (
            <span className="block truncate text-xs italic text-muted" title={hint.summary}>
              AI suggests: {hint.suggestedPriority} · {hint.summary}
              {hint.needsReview ? " (needs review)" : ""}
            </span>
          )}
        </span>
        <span className={CELL}>
          <Badge tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Badge>
        </span>
        <span className={CELL} title={holder.label}>
          <Badge tone={holder.kind === "officer" ? "sea" : holder.kind === "you" ? "warning" : "neutral"}>Waiting on: {holderText}</Badge>
        </span>
        <span className={cx(CELL, "truncate")}>{c.assigneeName ?? <span className="text-muted">Unassigned</span>}</span>
        <span className={cx(CELL, "text-muted")} title="Time since the last status change">
          {fmtAgo(c.updatedAt, now)}
        </span>
      </Link>
    </li>
  );
}

export default async function OfficerQueuePage({ searchParams }: PageProps<"/officer">) {
  const me = await requireOfficerPage();
  const sp = await searchParams;
  const tab = sp.view === "closed" ? "closed" : "open";
  const filter: FilterKey = FILTERS.some((f) => f.key === sp.f) ? (sp.f as FilterKey) : "all";

  const store = getStore();
  const now = store.clock().now();
  const all = store.listClaims();
  const filtered = all.filter((c) => (filter === "unassigned" ? c.assigneeId === null : filter === "mine" ? c.assigneeId === me.id : true));
  const rows = buildQueue(filtered, now, tab);
  const openCount = all.filter((c) => !isClosed(c)).length;
  const href = (view: string, f: string) => `/officer?view=${view}&f=${f}`;

  return (
    <>
      <div className="w-full space-y-5">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Claims queue</h1>
            <p className="text-sm text-muted">
              {tab === "open" ? "Most urgent first. Score = rules only (injury, drivable, waiting time, police deadline)." : "Closed claims, most recently changed first."}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <div role="group" aria-label="Open or closed" className="flex gap-1">
              <Link href={href("open", filter)} aria-current={tab === "open" ? "page" : undefined} className={cx("rounded-lg px-3 py-1.5 border border-line", tab === "open" && "bg-sea text-white border-sea")}>
                Open ({openCount})
              </Link>
              <Link href={href("closed", filter)} aria-current={tab === "closed" ? "page" : undefined} className={cx("rounded-lg px-3 py-1.5 border border-line", tab === "closed" && "bg-sea text-white border-sea")}>
                Closed ({all.length - openCount})
              </Link>
            </div>
            <div role="group" aria-label="Filter" className="flex gap-1">
              {FILTERS.map((f) => (
                <Link key={f.key} href={href(tab, f.key)} aria-current={filter === f.key ? "page" : undefined} className={cx("rounded-lg px-3 py-1.5 border border-line", filter === f.key && "bg-sand/70 font-semibold")}>
                  {f.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
          <div className={cx("hidden gap-x-3 lg:grid", COLS, "border-b border-line bg-page px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted")} aria-hidden="true">
            <span>Score</span>
            <span>Claim</span>
            <span>Claimant · what</span>
            <span>Why · flags · AI hint</span>
            <span>Status</span>
            <span>Waiting on</span>
            <span>Assignee</span>
            <span>Last change</span>
          </div>
          {rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-muted">No {tab} claims match this filter.</p>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <Row key={r.claim.id} r={r} now={now} />
              ))}
            </ul>
          )}
        </div>
        <p className="mt-3 text-xs text-muted">AI suggestions are hints only. They never change a score or the order. Demo data, all fictional.</p>
      </div>
    </>
  );
}
