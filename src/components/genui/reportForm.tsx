/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { parseRinggitToSen } from "../../core/money";
import { checkClaimAgainstPolicy, type PolicyFlag } from "../../core/policy";
import { kindsFor, type IncidentKind, type Line, type Policy } from "../../core/types";
import type { FieldId } from "../../genui/plan";
import { fromLocalInput } from "../claimant/format";
import UrgencyPreview from "../claimant/UrgencyPreview";
import { uploadPhoto } from "../claimant/photoUpload";
import SuperUrgentToggle, { type UrgentChoice } from "../claimant/SuperUrgent";
import { FIELD_META } from "./fieldMeta";
import PolicyNote from "./PolicyNote";
import TellYourStory from "./TellYourStory";

// One shared form state for whichever form block the plan chose (StepCard wizard or CompactForm). Submits to POST /api/claims.
// Which fields are required comes from the block's pinned requiredFields, never from the model.

export type YesNo = "" | "yes" | "no";
export interface FormValues {
  line: Line;
  what: string; when: string; where: string; plate: string; address: string;
  injured: YesNo; drivable: YesNo; police: YesNo;
  description: string; estimate: string;
}
type Errors = Partial<Record<FieldId, string>>;

interface FormApi {
  values: FormValues;
  set: (field: keyof FormValues, value: string) => void;
  errors: Errors;
  /** Check the given fields; sets error messages; returns true when all are fine. */
  validate: (fields: FieldId[], required: FieldId[]) => boolean;
  submit: (required: FieldId[]) => Promise<void>;
  /** The policy this claim is filed under (D-38). Its plate or address is fixed and read-only on the form. */
  policy: Policy | null;
  /** The pure policy check, run live in the browser as type, date and estimate change. The server checks again. */
  policyFlags: PolicyFlag[];
  /** Set when the incident date is outside the policy period (or in the future). */
  policyDateError: string | null;
  submitting: boolean;
  serverError: string | null;
  /** Photos picked on the form (already shrunk). Uploaded right after the claim is created (D-37). */
  photos: Blob[];
  setPhotos: (photos: Blob[]) => void;
}

const Ctx = createContext<FormApi | null>(null);
export const useReportForm = () => useContext(Ctx);

function check(field: FieldId, v: FormValues, required: boolean): string | null {
  if (field === "photo" || field === "police") return null;
  const raw = (v as unknown as Record<string, string>)[field] ?? "";
  if (field === "estimate") return raw.trim() && parseRinggitToSen(raw) === null ? FIELD_META.estimate.error : null;
  if (required && !raw.trim()) return FIELD_META[field].error;
  return null;
}

export function ReportFormProvider({ defaultWhen, policy = null, line = policy?.line ?? "vehicle", children }: { defaultWhen: string; policy?: Policy | null; line?: Line; children: ReactNode }) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>({
    line, what: "", when: defaultWhen, where: "", plate: policy?.plate ?? "", address: policy?.address ?? "", injured: "", drivable: "", police: "", description: "", estimate: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Blob[]>([]);
  const [urgent, setUrgent] = useState<UrgentChoice | null>(null);

  const set = useCallback((field: keyof FormValues, value: string) => {
    if (policy && (field === "plate" || field === "address" || field === "line")) return; // fixed by the policy
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }, [policy]);

  // The same pure check the server runs, so the claimant sees a problem before sending. Flags only warn.
  const live = useMemo(() => {
    const none = { flags: [] as PolicyFlag[], dateError: null as string | null };
    if (!policy || !values.when) return none;
    let incidentAt: string;
    try { incidentAt = fromLocalInput(values.when); } catch { return none; }
    const chosen = (kindsFor(policy.line) as readonly string[]).includes(values.what);
    const estimate = values.estimate.trim() ? parseRinggitToSen(values.estimate) : null;
    const r = checkClaimAgainstPolicy(policy, { what: chosen ? (values.what as IncidentKind) : "other", incidentAt, estimatedSen: estimate }, new Date());
    return { flags: r.flags, dateError: r.errors.find((e) => e.field === "incidentAt")?.message ?? null };
  }, [policy, values.when, values.what, values.estimate]);

  const validate = useCallback(
    (fields: FieldId[], required: FieldId[]) => {
      const next: Errors = {};
      for (const f of fields) {
        const msg = check(f, values, required.includes(f));
        if (msg) next[f] = msg;
      }
      if (fields.includes("when") && !next.when && live.dateError) next.when = live.dateError;
      setErrors((e) => ({ ...e, ...Object.fromEntries(fields.map((f) => [f, next[f]])) }));
      return Object.keys(next).length === 0;
    },
    [values, live.dateError],
  );

  const submit = useCallback(
    async (required: FieldId[]) => {
      setServerError(null);
      const all = Object.keys(FIELD_META) as FieldId[];
      if (!validate(all, required)) return;
      setSubmitting(true);
      const body = {
        what: values.what,
        incidentAt: fromLocalInput(values.when),
        location: values.where.trim(),
        description: values.description.trim(),
        // The policy decides the line, the plate and the address; the server ignores anything else.
        policyId: policy?.id ?? "",
        line: values.line,
        injured: values.injured === "yes",
        // A home claim has no drivable question; the API stores it as drivable.
        drivable: values.line === "property" ? true : values.drivable === "yes",
        policeReportFiled: values.police === "yes",
        ...(values.estimate.trim() ? { estimate: values.estimate.trim() } : {}),
        ...(urgent ? { urgent: { reason: urgent.reason, ...(urgent.note.trim() ? { note: urgent.note.trim() } : {}) } } : {}),
      };
      try {
        const res = await fetch("/api/claims", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (data.field === "incidentAt" && typeof data.error === "string") setErrors((e) => ({ ...e, when: data.error }));
          setServerError(data.error ?? "Something went wrong. Please try again.");
          setSubmitting(false);
          return;
        }
        // Photos go up one by one after the claim exists; a failed photo never blocks the claim itself.
        let failed = 0;
        for (const p of photos) if (await uploadPhoto(data.claim.id, p)) failed++;
        router.push(`/claim/${data.claim.id}${failed ? `?photosFailed=${failed}` : ""}`);
      } catch {
        setServerError("We could not reach the server. Please try again.");
        setSubmitting(false);
      }
    },
    [validate, values, router, photos, urgent, policy],
  );

  const api = useMemo(
    () => ({ values, set, errors, validate, submit, policy, policyFlags: live.flags, policyDateError: live.dateError, submitting, serverError, photos, setPhotos }),
    [values, set, errors, validate, submit, policy, live, submitting, serverError, photos],
  );
  return <Ctx.Provider value={api}>
      <TellYourStory />
      <PolicyNote />
      {children}
      <SuperUrgentToggle value={urgent} onChange={setUrgent} />
      <UrgencyPreview injured={values.injured} drivable={values.drivable} police={values.police} when={values.when} urgent={!!urgent} />
    </Ctx.Provider>;
}
