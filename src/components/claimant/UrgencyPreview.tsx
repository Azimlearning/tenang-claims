/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-13
 * Human review: — — (pending)
 */
"use client";

import { useState } from "react";
import { BAND_LABEL, urgencyBand, urgencyScore } from "../../core/urgency";
import { Badge } from "../ui/primitives";
import { BAND_TONE } from "./bandTone";
import { fromLocalInput } from "./format";

// Live preview on the report form: same pure urgencyScore() the officer queue uses, run in the browser.
// A brand-new claim is "submitted" and was last changed now, so only the answers and the incident time matter.
// An unanswered question counts as the calm answer until the claimant answers it.

type YesNo = "" | "yes" | "no";

export default function UrgencyPreview({ injured, drivable, police, when, urgent = false }: { injured: YesNo; drivable: YesNo; police: YesNo; when: string; urgent?: boolean }) {
  const [now] = useState(() => new Date());
  const incident = when ? new Date(fromLocalInput(when)) : now;
  const { score, reasons } = urgencyScore(
    {
      status: "submitted",
      injured: injured === "yes",
      drivable: drivable !== "no",
      policeReportFiled: police === "yes",
      incidentAt: Number.isNaN(incident.getTime()) ? now : incident,
      lastChangeAt: now,
      claimantUrgent: urgent,
    },
    now,
  );
  const band = urgencyBand(score);

  return (
    <div role="status" aria-live="polite" className="mt-4 space-y-2 rounded-xl border border-line bg-card p-4">
      <p className="flex flex-wrap items-center gap-2 font-medium">
        Your claim will be marked: <Badge tone={BAND_TONE[band]} className="text-sm">{BAND_LABEL[band]} priority</Badge>
      </p>
      {reasons.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Why this priority">
          {reasons.map((r) => (
            <li key={r.code} className="rounded-full border border-line px-2.5 py-0.5 text-sm">{r.label}</li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted">It only decides who looks first. It never changes what you are owed.</p>
    </div>
  );
}
