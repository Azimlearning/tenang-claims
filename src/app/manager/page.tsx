/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-12
 * Human review: — — (pending)
 */
import Link from "next/link";
import { getStore } from "@/db/store";
import { INCIDENT_LABEL } from "@/core/types";
import { STATUS_LABEL } from "@/core/status";
import { BAND_LABEL, type UrgencyBand } from "@/core/urgency";
import { Badge, Card, STATUS_TONE, cx } from "@/components/ui/primitives";
import { fmtAgo } from "@/components/officer/format";
import { ReassignForm } from "@/components/manager/ReassignForm";
import { requireManagerPage } from "@/components/manager/guard";
import { buildTeamView } from "@/components/manager/team";

// Team dashboard (server component). Read-only numbers plus the reassign form. The manager never approves,
// rejects, takes on or requests info: only the assigned officer decides.

const BAND_STYLE: Record<UrgencyBand, string> = {
  high: "bg-coral text-white",
  medium: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100",
  low: "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100",
};

function Stat({ label, value, note, className }: { label: string; value: number; note?: string; className?: string }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={cx("mt-1 inline-block rounded-lg font-mono text-4xl font-bold", className)}>{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </Card>
  );
}

export default async function ManagerPage() {
  await requireManagerPage();
  const store = getStore();
  const now = store.clock().now();
  const officers = store.listUsers().filter((u) => u.role === "officer");
  const view = buildTeamView(store.listClaims(), officers, now, (id) => store.getHistory(id));
  const options = officers.map((o) => ({ id: o.id, name: o.name }));

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Team</h1>
        <p className="text-sm text-muted">You oversee the queue and can hand a claim to another officer. Only the assigned officer approves, rejects or asks for more information.</p>
      </div>

      <section aria-label="Open claims by urgency" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Open claims" value={view.openCount} />
        {(["high", "medium", "low"] as const).map((b) => (
          <Stat key={b} label={`${BAND_LABEL[b]} urgency`} value={view.bands[b]} className={cx("px-2", BAND_STYLE[b])} />
        ))}
        <Stat label="Unassigned" value={view.unassigned} note="Open, no officer yet" />
      </section>

      <section aria-labelledby="officers-h">
        <h2 id="officers-h" className="mb-2 text-base font-semibold">Officers</h2>
        <div className="overflow-x-auto rounded-2xl border border-line bg-card shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-page text-xs font-semibold uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-3 py-2">Officer</th>
                <th scope="col" className="px-3 py-2">Open claims</th>
                <th scope="col" className="px-3 py-2">Waiting over 3 days</th>
                <th scope="col" className="px-3 py-2">Overdue deadlines</th>
                <th scope="col" className="px-3 py-2">Oldest waiting</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {view.officers.map((o) => (
                <tr key={o.officer.id}>
                  <th scope="row" className="px-3 py-2 font-medium">{o.officer.name}</th>
                  <td className="px-3 py-2 font-mono">{o.open}</td>
                  <td className="px-3 py-2">{o.waitingOver3Days > 0 ? <Badge tone="warning">{o.waitingOver3Days}</Badge> : <span className="font-mono">0</span>}</td>
                  <td className="px-3 py-2">{o.overdue > 0 ? <Badge tone="danger">{o.overdue}</Badge> : <span className="font-mono">0</span>}</td>
                  <td className="px-3 py-2">
                    {o.oldestWaiting ? (
                      <>
                        <Link href={`/officer/claim/${o.oldestWaiting.claimId}`} className="font-mono font-semibold text-sea underline">
                          {o.oldestWaiting.claimId}
                        </Link>{" "}
                        <span className="text-muted">{fmtAgo(o.oldestWaiting.updatedAt, now)}</span>
                      </>
                    ) : (
                      <span className="text-muted">Nothing waiting</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="esc-h" className="space-y-2">
        <h2 id="esc-h" className="text-base font-semibold">
          Needs your attention <span className="font-normal text-muted">({view.escalations.length})</span>
        </h2>
        <p className="text-sm text-muted">High urgency with no officer, waiting on us over 3 days, or a deadline already passed. Most urgent first.</p>
        {view.escalations.length === 0 ? (
          <Card className="text-center text-muted">Nothing needs escalating right now.</Card>
        ) : (
          <ul className="space-y-3">
            {view.escalations.map((e) => (
              <li key={e.claim.id}>
                <Card className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className={cx("inline-flex h-9 min-w-12 items-center justify-center rounded-lg px-2 font-mono text-base font-bold", BAND_STYLE[e.band])} title={`Urgency score ${e.score}, ${BAND_LABEL[e.band]}`}>
                      {e.score}
                    </span>
                    <Link href={`/officer/claim/${e.claim.id}`} className="font-mono font-semibold text-sea underline">
                      {e.claim.id}
                    </Link>
                    <span className="text-sm">
                      {e.claim.claimantName} · {INCIDENT_LABEL[e.claim.what]}
                    </span>
                    <Badge tone={STATUS_TONE[e.claim.status]}>{STATUS_LABEL[e.claim.status]}</Badge>
                    <span className="text-sm text-muted">
                      {e.claim.assigneeName ?? "Unassigned"} · last change {fmtAgo(e.claim.updatedAt, now)}
                    </span>
                  </div>
                  <ul className="flex flex-wrap gap-1.5" aria-label="Why it needs attention">
                    {e.reasons.map((r) => (
                      <li key={r.code}>
                        <Badge tone={r.code === "deadline_overdue" ? "danger" : "warning"}>{r.label}</Badge>
                      </li>
                    ))}
                  </ul>
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium text-sea focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea">Reassign</summary>
                    <div className="mt-2">
                      <ReassignForm claimId={e.claim.id} currentAssigneeId={e.claim.assigneeId} officers={options} />
                    </div>
                  </details>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-xs text-muted">Scores and bands come from the same rules as the officer queue. Demo data, all fictional.</p>
    </div>
  );
}
