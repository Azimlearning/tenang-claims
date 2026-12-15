/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { parseRinggitToSen } from "../../core/money";
import type { Line } from "../../core/types";
import type { FieldId } from "../../genui/plan";
import { fromLocalInput } from "../claimant/format";
import UrgencyPreview from "../claimant/UrgencyPreview";
import { uploadPhoto } from "../claimant/photoUpload";
import SuperUrgentToggle, { type UrgentChoice } from "../claimant/SuperUrgent";
import { FIELD_META } from "./fieldMeta";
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

export function ReportFormProvider({ defaultWhen, line = "vehicle", children }: { defaultWhen: string; line?: Line; children: ReactNode }) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>({
    line, what: "", when: defaultWhen, where: "", plate: "", address: "", injured: "", drivable: "", police: "", description: "", estimate: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Blob[]>([]);
  const [urgent, setUrgent] = useState<UrgentChoice | null>(null);

  const set = useCallback((field: keyof FormValues, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }, []);

  const validate = useCallback(
    (fields: FieldId[], required: FieldId[]) => {
      const next: Errors = {};
      for (const f of fields) {
        const msg = check(f, values, required.includes(f));
        if (msg) next[f] = msg;
      }
      setErrors((e) => ({ ...e, ...Object.fromEntries(fields.map((f) => [f, next[f]])) }));
      return Object.keys(next).length === 0;
    },
    [values],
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
        line: values.line,
        plate: values.line === "vehicle" ? values.plate.trim() : "",
        address: values.line === "property" ? values.address.trim() : "",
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
    [validate, values, router, photos, urgent],
  );

  const api = useMemo(() => ({ values, set, errors, validate, submit, submitting, serverError, photos, setPhotos }), [values, set, errors, validate, submit, submitting, serverError, photos]);
  return <Ctx.Provider value={api}>
      <TellYourStory />
      {children}
      <SuperUrgentToggle value={urgent} onChange={setUrgent} />
      <UrgencyPreview injured={values.injured} drivable={values.drivable} police={values.police} when={values.when} urgent={!!urgent} />
    </Ctx.Provider>;
}
