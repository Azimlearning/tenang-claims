/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-05
 * Human review: — — (pending)
 */
import { PRESETS } from "./presets";
import { personaKey, resolvePlan, type ResolvedPlan, type Screen, type ScreenPins } from "./plan";
import { livePlan } from "./live";
import rogue from "./replay/rogue.json";
import type { Needs } from "../core/types";

// Where a plan comes from (D-07): preset (default) | replay | live, plus the on-stage "rogue" fixture.
// Every source goes through resolvePlan(): validate → numberGuard → mergePins, else preset.

export const GENUI_MODES = ["preset", "replay", "live", "rogue"] as const;
export type GenuiMode = (typeof GENUI_MODES)[number];

export function defaultMode(): GenuiMode {
  const m = process.env.GENUI_MODE;
  return (GENUI_MODES as readonly string[]).includes(m ?? "") ? (m as GenuiMode) : "preset";
}

/** Recorded live responses, keyed "<screen>.<persona>". Filled by scripts/record-replay (P2). */
async function loadReplay(screen: Screen, persona: string): Promise<unknown | null> {
  try {
    const mod = await import(`./replay/${screen}.${persona}.json`);
    return mod.default ?? mod;
  } catch {
    return null;
  }
}

export async function getPlan(args: {
  screen: Screen;
  needs: Needs;
  pins: ScreenPins;
  mode: GenuiMode;
  /** Untrusted claimant text; only ever passed to the model inside a delimited data block. */
  description?: string;
}): Promise<ResolvedPlan & { mode: GenuiMode }> {
  const persona = personaKey(args.needs);
  const preset = PRESETS[args.screen][persona];
  let candidate: unknown = null;
  let source: "ai" | "replay" | "preset" = "preset";

  if (args.mode === "rogue") {
    candidate = rogue;
    source = "replay";
  } else if (args.mode === "replay") {
    candidate = await loadReplay(args.screen, persona);
    source = "replay";
  } else if (args.mode === "live") {
    candidate = await livePlan({ screen: args.screen, persona, needs: args.needs, pins: args.pins, description: args.description });
    source = "ai";
  }

  const resolved = resolvePlan(candidate, source, preset, args.pins, args.needs);
  if (resolved.fallbackReason) console.warn(`[genui] ${args.mode} → preset: ${resolved.fallbackReason}`);
  return { ...resolved, mode: args.mode };
}
