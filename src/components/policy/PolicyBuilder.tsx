/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatSen } from "../../core/money";
import { quote, type Product } from "../../core/cover";
import { t } from "../../i18n/en";
import { Button, Card } from "../ui/primitives";

// Picks covers and shows the total live. The server recomputes the same total when the policy is bought (D-31).
export default function PolicyBuilder({ product }: { product: Product }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [insured, setInsured] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const q = quote(product.line, picked)!;

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  async function buy() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          line: product.line,
          coverIds: picked,
          plate: product.line === "vehicle" ? insured : "",
          address: product.line === "property" ? insured : "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not buy the policy. Please try again.");
        return;
      }
      router.push(`/policies/${data.policy.id}`);
    } catch {
      setError("We could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="space-y-2">
        <label htmlFor="insured" className="block font-semibold">{product.line === "vehicle" ? "Car plate number" : "Property address"}</label>
        <input id="insured" value={insured} onChange={(e) => setInsured(e.target.value)} className="w-full rounded-xl border-2 border-line bg-card p-3" />
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">Covers</h2>
        <p className="text-muted">{product.base.label}: included in every policy.</p>
        <ul className="space-y-2">
          {product.options.map((o) => (
            <li key={o.id}>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-line p-3 has-[:checked]:border-sea has-[:checked]:bg-sea/10">
                <span className="flex items-center gap-3">
                  <input type="checkbox" className="h-5 w-5 accent-sea" checked={picked.includes(o.id)} onChange={() => toggle(o.id)} />
                  <span className="font-medium">{o.label}</span>
                </span>
                <span className="text-right text-sm text-muted">
                  +RM {o.sumRm.toLocaleString("en-MY")} insured · +RM {o.monthlyRm.toLocaleString("en-MY")} a month
                </span>
              </label>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="space-y-2">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div><dt className="text-sm text-muted">Insured total</dt><dd className="text-2xl font-bold">{formatSen(q.sumInsuredSen)}</dd></div>
          <div><dt className="text-sm text-muted">Monthly payment</dt><dd className="text-2xl font-bold">{formatSen(q.monthlySen)}</dd></div>
        </dl>
        <p className="text-sm text-muted">{t("policy.fake")}</p>
      </Card>

      {error && <p role="alert" className="rounded-xl border border-coral bg-coral/10 p-3 font-medium">{error}</p>}
      <Button type="button" onClick={buy} disabled={busy} className="px-6 py-3 text-lg">
        {busy ? "Buying…" : "Buy this policy"}
      </Button>
    </div>
  );
}
