/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-05, AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { presetFor } from "./presets";
import { personaKey, resolvePlan, type PersonaKey, type ResolvedPlan, type Screen, type ScreenPins } from "./plan";
import { livePlanWithSource } from "./live";
import { auditCandidate, type PlanAudit } from "./explain";
import { NO_SITUATION, type Situation } from "./situation";
import rogue from "./replay/rogue.json";
import type { Needs } from "../core/types";

// Where a plan comes from (D-07): preset (default) | replay | live, plus the on-stage "rogue" fixture.
// Every source goes through resolvePlan(): validate → numberGuard → mergePins, else preset.

export const GENUI_MODES = ["preset", "replay", "live", "rogue"] as const;
export type GenuiMode = (typeof GENUI_MODES)[number];

export function defaultMode(): GenuiMode {
  const m = process.env.GENUI_MODE;
  if ((GENUI_MODES as readonly string[]).includes(m ?? "")) return m as GenuiMode;
  // No setting: generate live whenever an AI key is configured (the chain still falls back to the preset).
  return process.env.ANTHROPIC_API_KEY || process.env.OPENROUTER_API_KEY ? "live" : "preset";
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

/** What the UI shows about a plan: the resolved plan plus where it came from and what the guard saw. */
export interface PlanView extends ResolvedPlan {
  mode: GenuiMode;
  persona: PersonaKey;
  /** Human label for the source badge, e.g. "Live AI (Claude Haiku)", "Preset", "Rogue test". */
  sourceLabel: string;
  /** Read-only audit of the candidate (empty for presets). Display only: resolvePlan already decided. */
  audit: PlanAudit;
  /** The situation this plan was made for (facts from code, plus anything said in a quiz preview). */
  situation: Situation;
}

function liveModelName(provider: "openrouter" | "anthropic"): string {
  return provider === "anthropic" ? process.env.ANTHROPIC_MODEL || "Claude Haiku" : process.env.OPENROUTER_MODEL || "Nemotron via OpenRouter";
}

export async function getPlan(args: {
  screen: Screen;
  needs: Needs;
  pins: ScreenPins;
  mode: GenuiMode;
  /** Untrusted claimant text; only ever passed to the model inside a delimited data block. */
  description?: string;
  /** What is going on right now (situation.ts). Defaults to nothing special. */
  situation?: Situation;
}): Promise<PlanView> {
  const persona = personaKey(args.needs);
  const situation = args.situation ?? NO_SITUATION;
  const preset = presetFor(args.screen, args.needs, situation);
  let candidate: unknown = null;
  let source: "ai" | "replay" | "preset" = "preset";
  let model: string | null = null;

  if (args.mode === "rogue") {
    candidate = rogue;
    source = "replay";
  } else if (args.mode === "replay") {
    candidate = await loadReplay(args.screen, persona);
    source = "replay";
  } else if (args.mode === "live") {
    const res = await livePlanWithSource({ screen: args.screen, persona, needs: args.needs, pins: args.pins, description: args.description, situation });
    candidate = res?.plan ?? null;
    model = res ? liveModelName(res.source) : null;
    source = "ai";
  }

  const resolved = resolvePlan(candidate, source, preset, args.pins, args.needs, situation);
  if (resolved.fallbackReason) console.warn(`[genui] ${args.mode} → preset: ${resolved.fallbackReason}`);
  const sourceLabel =
    args.mode === "rogue"
      ? "Rogue AI test"
      : resolved.source === "ai"
        ? `Live AI${model ? ` (${model})` : ""}`
        : resolved.source === "replay"
          ? "Recorded AI"
          : resolved.badge;
  return { ...resolved, mode: args.mode, persona, sourceLabel, audit: auditCandidate(candidate, args.pins), situation };
}
