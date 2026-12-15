/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
import { fmtPolicyDay, checkStoredClaim, insuredLabel, planLabel } from "../../core/policy";
import { formatSen } from "../../core/money";
import type { Claim, Policy } from "../../core/types";
import { t } from "../../i18n/en";
import { Badge, Card } from "../ui/primitives";

// The policy a claim was filed under, plus what the policy check raised (D-38). Server component, no client state.
// "claimant" is the small "Your policy" card on the tracker; "officer" is the "Policy check" card (officers and managers).
// The flags are warnings only: every sentence is pinned text and says an officer decides.

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  );
}

export default function PolicyCard({ policy, claim, audience }: { policy: Policy | null; claim: Claim; audience: "claimant" | "officer" }) {
  const officer = audience === "officer";
  const title = officer ? t("policy.card.officer") : t("policy.card.claimant");
  if (!policy) {
    return (
      <Card className={officer ? "border-dashed bg-page" : "space-y-1"}>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="font-medium">{t("policy.card.none")}</p>
        <p className="text-sm text-muted">{t("policy.card.noneBody")}</p>
      </Card>
    );
  }
  const { errors, flags } = checkStoredClaim(policy, claim);
  const items = [...errors.map((e) => ({ key: `e-${e.field}`, tone: "warning" as const, text: e.message })), ...flags.map((f) => ({ key: f.code, tone: f.severity === "warn" ? ("warning" as const) : ("neutral" as const), text: f.text }))];
  return (
    <Card className="space-y-3">
      <h2 className="text-base font-semibold">{title}</h2>
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <Row label={t("policy.label.plan")}>{planLabel(policy.plan)}</Row>
        {officer && <Row label={t("policy.label.policyNo")}><span className="font-mono">{policy.policyNo}</span></Row>}
        {officer && <Row label={t("policy.label.for")}>{insuredLabel(policy)}</Row>}
        <Row label={t("policy.label.period")}>{fmtPolicyDay(policy.startsAt)} to {fmtPolicyDay(policy.endsAt)}</Row>
        <Row label={t("policy.label.sum")}>{formatSen(policy.sumInsuredSen)}</Row>
        <Row label={t("policy.label.excess")}>{formatSen(policy.excessSen)}</Row>
        {officer && <Row label={t("policy.label.addOns")}>{policy.addOns.length ? policy.addOns.map((a) => t(`policy.addOn.${a}`)).join(", ") : t("policy.addOns.none")}</Row>}
      </dl>
      {items.length === 0 ? (
        <p className="text-sm text-muted">{t("policy.card.noFlags")}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.key} className="flex items-start gap-2 text-sm">
              <Badge tone={i.tone}>{i.tone === "warning" ? "Flag" : "Note"}</Badge>
              <span>{i.text}</span>
            </li>
          ))}
        </ul>
      )}
      {items.some((i) => i.tone === "warning") && <p className="text-xs text-muted">{t("policy.card.flagsIntro")}</p>}
    </Card>
  );
}
