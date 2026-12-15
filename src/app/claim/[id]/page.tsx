/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-14
 * Human review: — — (pending)
 */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "../../../auth/session";
import { canRead } from "../../../auth/guard";
import { getStore } from "../../../db/store";
import { buildPins } from "../../../core/pins";
import { TERMINAL } from "../../../core/status";
import { INCIDENT_LABEL } from "../../../core/types";
import { getPlan } from "../../../genui/source";
import { pinnedFactsFor } from "../../../genui/explain";
import ClaimantActions from "../../../components/claimant/ClaimantActions";
import { fmtDateTime } from "../../../components/claimant/format";
import UrgencyCard from "../../../components/claimant/UrgencyCard";
import { currentGenuiMode } from "../../../components/genui/mode";
import AdaptiveScreen from "../../../components/genui/AdaptiveScreen";
import PinLock from "../../../components/genui/PinLock";
import { Badge, Card, STATUS_TONE, cx } from "../../../components/ui/primitives";

// Adaptive tracker. Pins come from buildPins(); the plan only arranges them. The action area is rendered
// OUTSIDE the plan so no plan can remove it. Owner or officer only.
export default async function ClaimPage({ params }: PageProps<"/claim/[id]">) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  const store = getStore();
  const claim = store.getClaim(id);
  if (!claim) notFound();
  if (!canRead(user, claim)) redirect("/claims");

  const owner = store.getUser(claim.claimantId);
  const needs = owner?.needs ?? user.needs; // an officer previewing sees what the claimant sees
  const isOwner = user.id === claim.claimantId;
  const pins = buildPins(claim, store.getHistory(id), store.clock().now());
  const resolved = await getPlan({
    screen: "track",
    needs,
    pins: { screen: "track", pins },
    mode: await currentGenuiMode(),
    description: claim.description,
  });
  const closed = TERMINAL.includes(claim.status);
  const closing = [...pins.history].reverse().find((h) => h.to === pins.statusLabel);
  const planHasBuddy = resolved.plan.blocks.some((b) => b.component === "BuddyTip" && typeof b.slots.text === "string");
  const moodOverride = claim.status === "approved" ? "celebrate" : claim.status === "rejected" ? "sorry" : undefined;

  return (
    <div className={cx("mx-auto max-w-3xl space-y-6", resolved.plan.textScale === "large" && "text-scale-large")}>
      <header className="space-y-2">
        <Link href={isOwner ? "/claims" : "/officer"} className="text-sm font-medium text-sea underline underline-offset-4">
          {isOwner ? "All my claims" : "Back to the officer queue"}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">Claim {claim.id}</h1>
          <Badge tone={STATUS_TONE[claim.status]} className="text-sm">{pins.statusLabel}</Badge>
        </div>
        <p className="text-muted">{INCIDENT_LABEL[claim.what]} · {claim.location}</p>
      </header>

      {isOwner && (
        <ClaimantActions
          claimId={claim.id}
          status={claim.status}
          openQuestion={pins.openQuestion}
          officerName={claim.assigneeName}
          policeReportFiled={claim.policeReportFiled}
          closingReason={closing?.reason ?? null}
          planHasBuddy={planHasBuddy}
        />
      )}

      <AdaptiveScreen
        screen="track"
        claimId={claim.id}
        initial={resolved}
        needs={needs}
        facts={pinnedFactsFor({ screen: "track", pins })}
        moodOverride={moodOverride}
        canAdapt={isOwner && user.role === "claimant"}
      />

      {isOwner && !closed && <UrgencyCard claim={claim} now={store.clock().now()} pinnedNumbers={pins.numbers} />}

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">Your report</h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">When</dt><dd>{fmtDateTime(claim.incidentAt)}</dd></div>
          {claim.line === "property"
            ? <div className="sm:col-span-2"><dt className="text-sm text-muted">Property address</dt><dd className="break-words">{claim.address}</dd></div>
            : <div><dt className="text-sm text-muted">Number plate</dt><dd>{claim.plate}</dd></div>}
          <div><dt className="text-sm text-muted">Repair estimate</dt><dd>{pins.estimate} <PinLock what="repair estimate" /></dd></div>
          <div><dt className="text-sm text-muted">Police report</dt><dd>{claim.policeReportFiled ? "Made" : "Not yet"}</dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-muted">Your description</dt><dd className="whitespace-pre-wrap break-words">{claim.description}</dd></div>
        </dl>
        <div>
          <h3 className="text-sm font-semibold text-muted">Documents your officer may ask for</h3>
          <ul className="list-disc pl-5">{pins.requiredDocuments.map((d) => <li key={d}>{d}</li>)}</ul>
        </div>
      </Card>

      {pins.legal.map((l) => (
        <p key={l} className="text-sm text-muted">
          {l} <PinLock what="legal text" />
        </p>
      ))}
    </div>
  );
}
