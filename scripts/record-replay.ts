/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-08
 * Human review: — — (pending)
 */
// Records REAL model plans as replay fixtures (brief §6: replay = "JSON fixtures recorded from earlier live calls").
// Run:  npx jiti scripts/record-replay.ts      (jiti, because Node's own type-stripping cannot resolve our extensionless imports)
// Needs OPENROUTER_API_KEY and/or ANTHROPIC_API_KEY in the environment or in .env.local.
// It writes src/genui/replay/<screen>.<persona>.json ONLY when a live call returned a plan that resolvePlan accepts.
// Nothing here is ever hand-written. With no keys it says so and writes nothing.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { buildPins } from "../src/core/pins";
import { DEFAULT_NEEDS, type Claim, type HistoryRow, type Needs } from "../src/core/types";
import { livePlanWithSource } from "../src/genui/live";
import { buildReportPins, resolvePlan, type PersonaKey, type Screen, type ScreenPins } from "../src/genui/plan";
import { PRESETS } from "../src/genui/presets";

try {
  process.loadEnvFile(".env.local"); // Node 24; missing file is fine
} catch {
  /* no .env.local */
}

if (!process.env.OPENROUTER_API_KEY && !process.env.ANTHROPIC_API_KEY) {
  console.log("No OPENROUTER_API_KEY or ANTHROPIC_API_KEY found. Nothing recorded, no files written.");
  process.exit(0);
}

const PERSONAS: Record<PersonaKey, Needs> = {
  guided: { bigText: true, oneStep: true, pictures: true, hurry: false },
  hurry: { ...DEFAULT_NEEDS, hurry: true },
  standard: { ...DEFAULT_NEEDS },
};

// Fixture claim for the track screen: waiting on the claimant, so every deadline kind exists. Fake data only.
const NOW = new Date("2026-12-15T10:00:00+08:00");
const claim: Claim = {
  id: "TN-FIXTURE", claimantId: "u-fixture", claimantName: "Fixture Claimant", assigneeId: "u-officer", assigneeName: "Officer Fixture",
  status: "info_requested", what: "hit_while_parked", incidentAt: "2026-12-14T20:00:00+08:00", location: "Fixture car park",
  description: "Someone hit my parked car and left. The rear bumper is dented.", plate: "WXX 0000", line: "vehicle", policyId: null, address: "", injured: false, drivable: true,
  policeReportFiled: false, estimatedSen: null, keywordHits: [], duplicateOf: null, aiHint: null, claimantUrgent: false, urgentReason: null, urgentNote: null, urgentAt: null,
  createdAt: "2026-12-14T21:00:00+08:00", updatedAt: "2026-12-15T09:00:00+08:00",
};
const history: HistoryRow[] = [
  { id: 1, claimId: claim.id, actorId: "u-fixture", actorName: "Fixture Claimant", fromStatus: null, toStatus: "submitted", reason: null, at: "2026-12-14T21:00:00+08:00" },
  { id: 2, claimId: claim.id, actorId: "u-officer", actorName: "Officer Fixture", fromStatus: "submitted", toStatus: "in_review", reason: null, at: "2026-12-14T22:00:00+08:00" },
  { id: 3, claimId: claim.id, actorId: "u-officer", actorName: "Officer Fixture", fromStatus: "in_review", toStatus: "info_requested", reason: "Please send two photos of the damage.", at: "2026-12-15T09:00:00+08:00" },
];

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "genui", "replay");
mkdirSync(outDir, { recursive: true });

const written: string[] = [];
const skipped: string[] = [];
for (const screen of ["report", "track"] as Screen[]) {
  const pins: ScreenPins = screen === "report" ? { screen, pins: buildReportPins() } : { screen, pins: buildPins(claim, history, NOW) };
  for (const persona of Object.keys(PERSONAS) as PersonaKey[]) {
    const name = `${screen}.${persona}`;
    const needs = PERSONAS[persona];
    const res = await livePlanWithSource({ screen, persona, needs, pins });
    if (!res) {
      skipped.push(`${name} (no provider returned a valid plan)`);
      continue;
    }
    const check = resolvePlan(res.plan, "replay", PRESETS[screen][persona], pins, needs);
    if (check.source !== "replay") {
      skipped.push(`${name} (model plan rejected by resolvePlan: ${check.fallbackReason})`);
      continue;
    }
    const model = res.source === "openrouter" ? process.env.OPENROUTER_MODEL || "nvidia/nemotron-3.5-super-vl:free" : process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
    writeFileSync(join(outDir, `${name}.json`), JSON.stringify({ _recorded: new Date().toISOString(), _source: res.source, _model: model, ...res.plan }, null, 2) + "\n");
    written.push(`${name} (${res.source})`);
  }
}
console.log(`Written: ${written.length ? written.join(", ") : "none"}`);
if (skipped.length) console.log(`Skipped: ${skipped.join("; ")}`);
