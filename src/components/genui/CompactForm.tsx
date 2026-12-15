/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
"use client";

import type { FormEvent } from "react";
import { Send } from "lucide-react";
import type { FieldId } from "../../genui/plan";
import { Button, cx } from "../ui/primitives";
import FieldControl from "./fields";
import { useReportForm } from "./reportForm";
import type { BlockProps } from "./context";

// CompactForm: every field on one screen (the "in a hurry" persona). The model sets field order and grouping;
// requiredFields (and the fact that none can be dropped) are pinned in mergePins.

const WIDE: FieldId[] = ["description", "photo", "what"];

export default function CompactForm({ slots }: BlockProps) {
  const f = useReportForm();
  if (!f) return null;
  const required = (slots.requiredFields as FieldId[]) ?? [];
  const order = (slots.fieldOrder as FieldId[]) ?? [];
  const legal = (slots.legal as string[]) ?? [];
  const two = slots.grouping === "two-column";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await f!.submit(required);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"], fieldset[aria-describedby] input')?.focus());
  }

  return (
    <section aria-label="Report an accident" className="space-y-5 rounded-2xl border border-line bg-card p-5 shadow-sm">
      <h2 className="text-xl font-bold">Report an accident</h2>
      <form noValidate onSubmit={onSubmit} className="space-y-5">
        <div className={cx("grid gap-4", two && "sm:grid-cols-2")}>
          {order.map((fid) => (
            <div key={fid} className={cx(two && WIDE.includes(fid) && "sm:col-span-2")}>
              <FieldControl field={fid} variant="compact" />
              {!required.includes(fid) && fid !== "photo" && <p className="text-sm text-muted">Optional</p>}
            </div>
          ))}
        </div>
        {f.serverError && <p role="alert" className="rounded-xl border border-coral bg-coral/10 p-3 font-medium">{f.serverError}</p>}
        <Button type="submit" disabled={f.submitting}>
          <Send aria-hidden size={18} /> {f.submitting ? "Sending…" : "Submit claim"}
        </Button>
      </form>
      {legal.map((l) => <p key={l} className="text-sm text-muted">{l}</p>)}
    </section>
  );
}
