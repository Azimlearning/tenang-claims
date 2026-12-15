/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
"use client";

import { TriangleAlert } from "lucide-react";
import { fmtPolicyDay, insuredLabel, planLabel } from "../../core/policy";
import { t } from "../../i18n/en";
import { Card } from "../ui/primitives";
import { useReportForm } from "./reportForm";

// "Your policy" note on the report form (D-38). It names the policy the claim is filed under and shows the live policy check:
// a warning card when the type or estimate may not be covered. The date error sits under the date field. Plain text only;
// every sentence is pinned in src/i18n/en.ts. A flag never blocks sending: an officer decides.
export default function PolicyNote() {
  const f = useReportForm();
  const policy = f?.policy;
  if (!f || !policy) return null;
  const warn = f.policyFlags.filter((x) => x.severity === "warn");
  const info = f.policyFlags.filter((x) => x.severity === "info");
  return (
    <Card className="space-y-2" aria-labelledby="policy-note-title" role="region">
      <h2 id="policy-note-title" className="text-lg font-semibold">{t("policy.card.claimant")}</h2>
      <p>
        {t("policy.live.intro")
          .replace("{plan}", planLabel(policy.plan))
          .replace("{insured}", insuredLabel(policy))
          .replace("{no}", policy.policyNo)
          .replace("{start}", fmtPolicyDay(policy.startsAt))
          .replace("{end}", fmtPolicyDay(policy.endsAt))}
      </p>
      <div aria-live="polite" className="space-y-2">
        {warn.length > 0 && (
          <div className="space-y-1 rounded-xl border-2 border-amber bg-amber/15 p-3">
            {warn.map((w) => (
              <p key={w.code} className="flex items-start gap-2 font-medium">
                <TriangleAlert aria-hidden className="mt-0.5 shrink-0" size={20} /> {w.text}
              </p>
            ))}
            <p className="text-sm text-muted">{t("policy.card.flagsIntro")}</p>
          </div>
        )}
        {info.map((w) => <p key={w.code} className="text-sm text-muted">{w.text}</p>)}
      </div>
    </Card>
  );
}
