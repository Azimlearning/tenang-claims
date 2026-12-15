/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D
 * Human review: — — (pending)
 */
import Link from "next/link";
import { getStore } from "@/db/store";
import { STATUSES, STATUS_LABEL } from "@/core/status";
import { HOUR_MS } from "@/core/clock";
import { Badge, Card, STATUS_TONE } from "@/components/ui/primitives";
import { ClockPanel } from "@/components/officer/ClockPanel";
import { requireOfficerPage } from "@/components/officer/guard";
import { computeStats } from "@/components/officer/stats";
import { fmtSpan, fmtWhen } from "@/components/officer/format";

function Stat({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-mono text-4xl font-bold">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </Card>
  );
}

export default async function DashboardPage() {
  await requireOfficerPage();
  const store = getStore();
  const now = store.clock().now();
  const officers = store.listUsers().filter((u) => u.role === "officer");
  const stats = computeStats(store.listClaims(), officers, now);
  const offsetMs = store.clockOffsetMs();
  const offsetLabel = offsetMs === 0 ? "none" : `${offsetMs > 0 ? "+" : "-"}${fmtSpan(offsetMs)}`;
  const maxLoad = Math.max(1, ...stats.workload.map((w) => w.open));

  return (
    <>
      <div className="w-full space-y-5">
        <h1 className="text-xl font-semibold">Dashboard</h1>

        <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Open claims" value={stats.open} />
          <Stat label="Waiting over 3 days" value={stats.waitingOver3Days} note="Waiting on an officer, no change for more than 3 days" />
          <Stat label="Possible duplicates" value={stats.duplicates} note="Same plate or address, same incident day" />
          <Stat label="Closed claims" value={stats.byStatus.approved + stats.byStatus.rejected} />
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="mb-3 text-base font-semibold">Workload per officer</h2>
            <ul className="space-y-3 text-sm">
              {stats.workload.map((w) => (
                <li key={w.officer}>
                  <div className="flex justify-between">
                    <span>{w.officer}</span>
                    <span className="font-mono font-semibold">{w.open}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-line" role="img" aria-label={`${w.officer}: ${w.open} open claims`}>
                    <div className="h-2 rounded-full bg-sea" style={{ width: `${(w.open / maxLoad) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Open claims assigned to each officer. Unassigned claims are not counted.</p>
          </Card>

          <Card>
            <h2 className="mb-3 text-base font-semibold">Claims by status</h2>
            <ul className="space-y-2 text-sm">
              {STATUSES.map((s) => (
                <li key={s} className="flex items-center justify-between">
                  <Badge tone={STATUS_TONE[s]}>{STATUS_LABEL[s]}</Badge>
                  <span className="font-mono font-semibold">{stats.byStatus[s]}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card>
          <h2 className="mb-1 text-base font-semibold">Demo fast-forward</h2>
          <p className="mb-3 text-sm text-muted">
            Moves the clock this app uses, so waiting time and deadlines change without waiting. For the demo only; nothing real is changed.
          </p>
          <ClockPanel nowLabel={`${fmtWhen(now.toISOString())} MYT`} offsetLabel={offsetLabel} />
          <p className="mt-2 text-xs text-muted">
            Clock moved by {Math.round(Math.abs(offsetMs) / HOUR_MS)} h in total. Then see the effect in the{" "}
            <Link href="/officer" className="text-sea underline">
              queue
            </Link>
            .
          </p>
        </Card>
      </div>
    </>
  );
}
