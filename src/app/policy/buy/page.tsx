/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "../../../auth/session";
import { PRODUCTS } from "../../../core/policy";
import { LINES, type Line } from "../../../core/types";
import PolicyBuilder from "../../../components/policy/PolicyBuilder";

// Buy a dummy policy (D-31). Step 1: vehicle or property. Step 2: pick covers; the total updates as you pick.
export default async function BuyPolicyPage({ searchParams }: { searchParams: Promise<{ line?: string | string[] }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "claimant") redirect("/officer");

  const raw = (await searchParams).line;
  const picked = Array.isArray(raw) ? raw[0] : raw;
  if (!picked || !(LINES as readonly string[]).includes(picked)) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Buy a policy</h1>
          <p className="text-muted">Choose what you want to insure.</p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/policy/buy?line=vehicle" className="block rounded-2xl border-2 border-line bg-card p-6 shadow-sm hover:border-sea">
            <span className="block text-xl font-bold">Vehicle</span>
            <span className="mt-2 block text-muted">Cover for your car: collision, theft and windscreen.</span>
          </Link>
          <Link href="/policy/buy?line=property" className="block rounded-2xl border-2 border-line bg-card p-6 shadow-sm hover:border-sea">
            <span className="block text-xl font-bold">Property</span>
            <span className="mt-2 block text-muted">Cover for your home: break-in, fire, flood and storm.</span>
          </Link>
        </div>
      </div>
    );
  }

  const line = picked as Line;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Buy a {line === "vehicle" ? "car" : "home"} policy</h1>
        <p className="text-muted">Pick the covers you want. The total updates as you go.</p>
        <Link href="/policy/buy" className="inline-block text-sm font-medium text-sea underline">Choose a different kind of policy</Link>
      </header>
      <PolicyBuilder product={PRODUCTS[line]} />
    </div>
  );
}
