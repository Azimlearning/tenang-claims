/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C, AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
"use client";

import type { ReactNode } from "react";
import { Check, CarFront, CircleQuestionMark, Droplets, DoorOpen, Flame, KeyRound, ParkingMeter, Siren, TreePine, X, type LucideIcon } from "lucide-react";
import { INCIDENT_LABEL, kindsFor, type IncidentKind } from "../../core/types";
import { t } from "../../i18n/en";
import type { FieldId } from "../../genui/plan";
import { cx, inputClass } from "../ui/primitives";
import { FIELD_META } from "./fieldMeta";
import PhotoPreview from "./PhotoPreview";
import { useReportForm, type YesNo } from "./reportForm";

// One control per report-form field. Used by the StepCard wizard (variant "step", the question is a heading
// outside) and by CompactForm (variant "compact", each control has its own visible label).

const WHAT_ICON: Record<IncidentKind, LucideIcon> = {
  hit_while_parked: ParkingMeter,
  collision: CarFront,
  hit_and_run: Siren,
  theft: KeyRound,
  break_in: DoorOpen,
  house_fire: Flame,
  flood_water: Droplets,
  storm_tree: TreePine,
  other: CircleQuestionMark,
};

export const fieldDomId = (f: FieldId) => `field-${f}`;

function Choice({ name, value, checked, onChange, label, Icon, big, invalid }: {
  name: string; value: string; checked: boolean; onChange: () => void; label: string; Icon?: LucideIcon; big: boolean; invalid: boolean;
}) {
  return (
    <label className="block cursor-pointer">
      <input type="radio" className="peer sr-only" name={name} value={value} checked={checked} onChange={onChange} />
      <span
        className={cx(
          "flex items-center gap-3 rounded-2xl border-2 bg-card transition peer-checked:border-sea peer-checked:bg-sea/10",
          "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sea",
          invalid ? "border-coral" : "border-line hover:border-sea",
          big ? "min-h-20 p-4 text-lg font-semibold" : "min-h-11 px-3 py-2 font-medium",
        )}
      >
        {Icon && <Icon aria-hidden className={cx("shrink-0 text-sea", big ? "h-9 w-9" : "h-5 w-5")} />}
        {label}
      </span>
    </label>
  );
}

function YesNoField({ field, labelledBy, legend, big, pictures }: { field: "injured" | "drivable" | "police"; labelledBy?: string; legend?: string; big: boolean; pictures: boolean }) {
  const f = useReportForm()!;
  const v = f.values[field];
  const err = f.errors[field];
  const opts: { value: YesNo; label: string; Icon?: LucideIcon }[] = [
    { value: "yes", label: "Yes", Icon: pictures ? Check : undefined },
    { value: "no", label: "No", Icon: pictures ? X : undefined },
  ];
  return (
    <fieldset aria-labelledby={labelledBy} aria-describedby={err ? `${field}-err` : undefined} data-field={field} className="space-y-2">
      {legend && <legend className="mb-1 font-medium">{legend}</legend>}
      <div className="grid grid-cols-2 gap-3">
        {opts.map((o) => (
          <Choice key={o.value} name={field} value={o.value} checked={v === o.value} onChange={() => f.set(field, o.value)} label={o.label} Icon={o.Icon} big={big} invalid={!!err} />
        ))}
      </div>
      {err && <p id={`${field}-err`} role="alert" className="font-medium">{err}</p>}
    </fieldset>
  );
}

export default function FieldControl({ field, variant, pictures = false, labelledBy }: {
  field: FieldId; variant: "step" | "compact"; pictures?: boolean; labelledBy?: string;
}) {
  const f = useReportForm();
  if (!f) return null;
  const step = variant === "step";
  const meta = FIELD_META[field];
  // The incident date also shows the live policy-period error, before the claimant presses Next or Submit.
  const err = f.errors[field] ?? (field === "when" ? f.policyDateError ?? undefined : undefined);
  const id = fieldDomId(field);
  const common = {
    id,
    "data-field": field,
    "aria-invalid": err ? true : undefined,
    "aria-describedby": err ? `${field}-err` : undefined,
    "aria-labelledby": step ? labelledBy : undefined,
    className: cx(inputClass, step && "py-3 text-lg", err && "border-coral"),
  };
  const wrap = (control: ReactNode) => (
    <div className="space-y-1">
      {!step && <label htmlFor={id} className="block font-medium">{meta.label}</label>}
      {control}
      {err && <p id={`${field}-err`} role="alert" className="font-medium">{err}</p>}
    </div>
  );

  // The plate or address comes from the policy and cannot be edited (D-38).
  const fromPolicy = (value: string, policyNo: string) => (
    <>
      <input {...common} type="text" readOnly value={value} aria-describedby={[common["aria-describedby"], `${id}-policy`].filter(Boolean).join(" ")} className={cx(common.className, "bg-sand/40")} />
      <p id={`${id}-policy`} className="text-sm text-muted">{t("policy.readonly").replace("{no}", policyNo)}</p>
    </>
  );

  switch (field) {
    case "what":
      if (!step) {
        return wrap(
          <select {...common} value={f.values.what} onChange={(e) => f.set("what", e.target.value)}>
            <option value="">Choose…</option>
            {kindsFor(f.values.line).map((k) => <option key={k} value={k}>{INCIDENT_LABEL[k]}</option>)}
          </select>,
        );
      }
      return (
        <fieldset aria-labelledby={labelledBy} aria-describedby={err ? "what-err" : undefined} data-field="what" className="space-y-2">
          <div className="grid gap-3 sm:grid-cols-2">
            {kindsFor(f.values.line).map((k) => (
              <Choice key={k} name="what" value={k} checked={f.values.what === k} onChange={() => f.set("what", k)} label={INCIDENT_LABEL[k]} Icon={pictures ? WHAT_ICON[k] : undefined} big invalid={!!err} />
            ))}
          </div>
          {err && <p id="what-err" role="alert" className="font-medium">{err}</p>}
        </fieldset>
      );
    case "when":
      return wrap(<input {...common} type="datetime-local" value={f.values.when} onChange={(e) => f.set("when", e.target.value)} />);
    case "where":
      return wrap(<input {...common} type="text" maxLength={200} autoComplete="off" value={f.values.where} onChange={(e) => f.set("where", e.target.value)} />);
    case "plate":
      if (f.policy) return wrap(fromPolicy(f.values.plate, f.policy.policyNo));
      return wrap(<input {...common} type="text" maxLength={20} autoComplete="off" value={f.values.plate} onChange={(e) => f.set("plate", e.target.value.toUpperCase())} />);
    case "address":
      if (f.policy) return wrap(fromPolicy(f.values.address, f.policy.policyNo));
      return wrap(<input {...common} type="text" maxLength={200} autoComplete="street-address" value={f.values.address} onChange={(e) => f.set("address", e.target.value)} />);
    case "estimate":
      return wrap(<input {...common} type="text" inputMode="decimal" maxLength={15} autoComplete="off" value={f.values.estimate} onChange={(e) => f.set("estimate", e.target.value)} />);
    case "description":
      return wrap(<textarea {...common} rows={step ? 6 : 4} maxLength={2000} value={f.values.description} onChange={(e) => f.set("description", e.target.value)} />);
    case "injured":
    case "drivable":
    case "police":
      return <YesNoField field={field} labelledBy={step ? labelledBy : undefined} legend={step ? undefined : meta.label} big={step} pictures={pictures} />;
    case "photo":
      return (
        <div className="space-y-1">
          {!step && <p className="font-medium">{meta.label}</p>}
          <PhotoPreview />
        </div>
      );
  }
}
