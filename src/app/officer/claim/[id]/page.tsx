/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-D, AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/db/store";
import { buildPins } from "@/core/pins";
import { formatSen } from "@/core/money";
import { STATUS_LABEL, availableMoves } from "@/core/status";
import { INCIDENT_LABEL } from "@/core/types";
import { t } from "@/i18n/en";
import { Badge, Card, STATUS_TONE, cx } from "@/components/ui/primitives";
import type { MoveView } from "@/components/officer/ClaimActions";
import { ReviewAndActions } from "@/components/officer/AiReviewPanel";
import PhotoGallery from "@/components/claimant/PhotoGallery";
import PolicyCard from "@/components/claimant/PolicyCard";
import { Siren } from "lucide-react";
import { URGENT_REASON_LABEL } from "@/core/types";
import { ReassignForm } from "@/components/manager/ReassignForm";
import { requireStaffPage } from "@/components/manager/guard";
import { buildRow } from "@/components/officer/queue";
import { fmtAgo, fmtWhen } from "@/components/officer/format";

const DEADLINE_NAME = { police: "Police report", kfk: "Knock-for-knock notice", reply: "Claimant's reply" } as const;
const MOVE_LABEL = { in_review: "Take it on", info_requested: "Request more info", approved: "Approve", rejected: "Reject" } as const;

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

export default async function OfficerClaimPage({ params }: PageProps<"/officer/claim/[id]">) {
  const me = await requireStaffPage(); // an officer, or a manager (read-only plus reassign)
  const isManager = me.role === "manager";
  const { id } = await params;
  const store = getStore();
  const claim = store.getClaim(id);
  if (!claim) notFound();

  const now = store.clock().now();
  const history = store.getHistory(claim.id); // status moves only: what pins and claimants see
  const timeline = store.getHistory(claim.id, true); // plus staff-only reassignment notes
  const pins = buildPins(claim, history, now);
  const row = buildRow(claim, now);
  const hint = claim.aiHint;
  const alsoFlagged = store.listClaims().filter((c) => c.duplicateOf === claim.id);

  const moves: MoveView[] = availableMoves(claim, me).map((m) => ({
    to: m.to as MoveView["to"],
    label: MOVE_LABEL[m.to as keyof typeof MOVE_LABEL],
    reasonRequired: m.reasonRequired,
    reasonLabel: m.reasonLabel ?? null,
  }));
  const holderText = row.holder.kind === "officer" ? "Officer" : row.holder.kind === "you" ? "Claimant" : "Nobody";

  return (
    <>
      <div className="w-full space-y-5">
        <Link href={isManager ? "/manager" : "/officer"} className="text-sm text-sea hover:underline">
          ← Back to {isManager ? "team" : "queue"}
        </Link>
        <div className="mt-2 mb-4 flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl font-semibold">{claim.id}</h1>
          <Badge tone={STATUS_TONE[claim.status]}>{STATUS_LABEL[claim.status]}</Badge>
          <Badge tone={row.holder.kind === "officer" ? "sea" : row.holder.kind === "you" ? "warning" : "neutral"}>Waiting on: {holderText}</Badge>
          <span className="text-sm text-muted">
            {claim.claimantName} · handled by {claim.assigneeName ?? "nobody yet"} · last change {fmtAgo(claim.updatedAt, now)}
          </span>
        </div>

        {claim.duplicateOf && (
          <div role="note" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
            <strong>Possible duplicate</strong> of{" "}
            <Link href={`/officer/claim/${claim.duplicateOf}`} className="font-mono font-semibold underline">
              {claim.duplicateOf}
            </Link>{" "}
            ({claim.line === "property" ? "same address" : "same plate"}, same incident day). Check before approving.
          </div>
        )}
        {alsoFlagged.length > 0 && (
          <div role="note" className="mb-4 rounded-xl border border-line bg-card px-4 py-3 text-sm">
            Later claims flagged as possible duplicates of this one:{" "}
            {alsoFlagged.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ", "}
                <Link href={`/officer/claim/${c.id}`} className="font-mono font-semibold text-sea underline">
                  {c.id}
                </Link>
              </span>
            ))}
          </div>
        )}

        {claim.claimantUrgent && claim.urgentReason && (
          <div role="note" className="mb-4 flex items-start gap-3 rounded-2xl border-2 border-coral bg-coral/10 p-4">
            <Siren aria-hidden className="mt-0.5 shrink-0 text-coral" size={22} />
            <div>
              <p className="font-semibold">Claimant marked this super urgent: {URGENT_REASON_LABEL[claim.urgentReason]}.</p>
              {claim.urgentNote && <p className="text-sm">Their words: “{claim.urgentNote}”</p>}
              {claim.urgentAt && <p className="text-xs text-muted">Marked {fmtAgo(claim.urgentAt, now)}</p>}
            </div>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <Card>
              <h2 className="mb-3 text-base font-semibold">Claim details</h2>
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <Fact label="What happened">{INCIDENT_LABEL[claim.what]}</Fact>
                <Fact label="When">{fmtWhen(claim.incidentAt)} (MYT)</Fact>
                <Fact label="Where">{claim.location}</Fact>
                {claim.line === "property" ? (
                  <Fact label="Property address">{claim.address}</Fact>
                ) : (
                  <Fact label="Plate">
                    <span className="font-mono">{claim.plate}</span>
                  </Fact>
                )}
                <Fact label="Injured">{claim.injured ? "Yes" : "No"}</Fact>
                <Fact label="Car drivable">{claim.drivable ? "Yes" : "No"}</Fact>
                <Fact label="Police report">{claim.policeReportFiled ? "Filed" : "Not filed yet"}</Fact>
                <Fact label="Repair estimate">{formatSen(claim.estimatedSen)}</Fact>
              </dl>
              <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Description (written by the claimant)</h3>
              {/* Untrusted text: rendered as plain text only. */}
              <p className="mt-1 whitespace-pre-wrap break-words rounded-xl bg-page p-3 text-sm">{claim.description}</p>
              {claim.keywordHits.length > 0 && (
                <p className="mt-2 text-xs text-muted">Keyword safety net matched: {claim.keywordHits.join(", ")}</p>
              )}
            </Card>
            <PhotoGallery claimId={claim.id} photos={store.listPhotos(claim.id)} notes={store.getPhotoNotes(claim.id)} audience="officer" canUpload={false} remaining={0} />

            <Card>
              <h2 className="mb-3 text-base font-semibold">History</h2>
              <ol className="space-y-3 border-l-2 border-line pl-4 text-sm">
                {timeline.map((h) => (
                  <li key={h.id} className="relative">
                    <span className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full bg-sea" aria-hidden="true" />
                    <p>
                      <span className="font-semibold">{h.kind === "reassign" ? "Reassigned" : h.kind === "note" ? "Note" : h.fromStatus ? `${STATUS_LABEL[h.fromStatus]} → ${STATUS_LABEL[h.toStatus]}` : STATUS_LABEL[h.toStatus]}</span>{" "}
                      <span className="text-muted">
                        · {h.actorName} · {fmtWhen(h.at)}
                      </span>
                    </p>
                    {h.reason && <p className="mt-0.5 whitespace-pre-wrap break-words text-muted">{h.reason}</p>}
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <h2 className="mb-3 text-base font-semibold">Actions</h2>
              {isManager ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted">
                    You can read this claim and hand it to another officer. Only {claim.assigneeName ?? "the assigned officer"} can request info, approve or reject it.
                  </p>
                  {row.closed ? (
                    <p className="text-sm text-muted">This claim is closed, so it cannot be reassigned.</p>
                  ) : (
                    <ReassignForm
                      claimId={claim.id}
                      currentAssigneeId={claim.assigneeId}
                      officers={store.listUsers().filter((u) => u.role === "officer").map((u) => ({ id: u.id, name: u.name }))}
                    />
                  )}
                </div>
              ) : moves.length > 0 ? (
                <ReviewAndActions key={claim.status} claimId={claim.id} moves={moves} canReview={claim.assigneeId === me.id} />
              ) : (
                <p className="text-sm text-muted">
                  {claim.status === "approved" || claim.status === "rejected"
                    ? "This claim is closed."
                    : claim.status === "info_requested"
                      ? "Waiting for the claimant to answer. Nothing to do yet."
                      : `Only ${claim.assigneeName ?? "the assigned officer"} can request info, approve or reject this claim.`}
                </p>
              )}
            </Card>

            <PolicyCard policy={claim.policyId ? store.getPolicy(claim.policyId) : null} claim={claim} audience="officer" />

            <Card>
              <h2 className="mb-2 flex items-center justify-between text-base font-semibold">
                Urgency
                <span className={cx("rounded-lg px-2 py-0.5 font-mono text-lg", !row.closed && row.urgency.score >= 50 ? "bg-coral text-white" : "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100")}>
                  {row.closed ? "—" : row.urgency.score}
                </span>
              </h2>
              {row.closed ? (
                <p className="text-sm text-muted">Closed claims are not scored.</p>
              ) : row.urgency.reasons.length === 0 ? (
                <p className="text-sm text-muted">No urgency rules apply right now.</p>
              ) : (
                <ul className="flex flex-wrap gap-1">
                  {row.urgency.reasons.map((r) => (
                    <li key={r.code}>
                      <Badge tone="neutral">
                        +{r.points} {r.label}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-muted">Rules only. The AI suggestion below never changes this score.</p>
            </Card>

            <Card>
              <h2 className="mb-2 text-base font-semibold">Deadlines</h2>
              <ul className="space-y-2 text-sm">
                {pins.deadlines.map((d) => (
                  <li key={d.key} className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span>
                      <span className="font-medium">{DEADLINE_NAME[d.key]}</span>
                      <span className="block text-xs text-muted">due {fmtWhen(d.dueAt)}</span>
                    </span>
                    <Badge tone={d.done ? "success" : d.overdue ? "danger" : "neutral"}>{d.done ? "Done" : d.countdown}</Badge>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">{t("rule.footnote")}</p>
            </Card>

            <Card className="border-dashed bg-page">
              <h2 className="mb-1 text-base font-semibold text-muted">AI suggestion — hint only</h2>
              {hint ? (
                <div className="space-y-2 text-sm text-muted">
                  <p>
                    <span className="font-medium">AI suggests: {hint.suggestedPriority}</span> · {hint.summary}
                  </p>
                  {hint.missingInfo.length > 0 && <p>Possibly missing: {hint.missingInfo.join(", ")}</p>}
                  <p className="flex flex-wrap items-center gap-2 text-xs">
                    <span>Source: {hint.source}</span>
                    <span>Confidence: {Math.round(hint.confidence * 100)}%</span>
                    {hint.needsReview && <Badge tone="warning">Needs review</Badge>}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted">No AI suggestion for this claim.</p>
              )}
              <p className="mt-2 text-xs text-muted">A person decides. This does not change the urgency score or the order of the queue.</p>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
