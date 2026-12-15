/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-17
 * Human review: — — (pending)
 */
import { DEFAULT_NEEDS, normalizeNeeds, sameNeeds, type Needs } from "../core/types";

// READY-MADE PROFILES (J-17): named bundles of stated needs, PICKED by the person, never inferred (D-10).
// A profile only sets needs; the person can still change each need after picking one. Descriptions talk about
// what the screen does, not about who someone is. Research notes: docs/research/genui-situations.md.

export const PROFILE_IDS = ["standard", "senior", "busy", "plain", "helper"] as const;
export type ProfileId = (typeof PROFILE_IDS)[number];

/** Icon names; the UI maps them to lucide icons (this module stays free of React). */
export type ProfileIcon = "sparkles" | "glasses" | "zap" | "book" | "hand-helping";

export interface Profile {
  id: ProfileId;
  name: string;
  /** What the screen does, in plain words. */
  description: string;
  icon: ProfileIcon;
  needs: Needs;
}

const needs = (on: Partial<Needs>): Needs => normalizeNeeds({ ...DEFAULT_NEEDS, ...on });

export const PROFILES: readonly Profile[] = [
  { id: "standard", name: "Standard", description: "A clear, balanced screen. Nothing special switched on.", icon: "sparkles", needs: needs({}) },
  { id: "senior", name: "Senior-friendly", description: "Bigger text, one step at a time, with pictures next to the choices.", icon: "glasses", needs: needs({ bigText: true, oneStep: true, pictures: true }) },
  { id: "busy", name: "Busy professional", description: "The quick version: every question on one short screen.", icon: "zap", needs: needs({ hurry: true }) },
  { id: "plain", name: "Plain words", description: "Everyday words, short sentences and pictures. Terms are explained.", icon: "book", needs: needs({ plainWords: true, pictures: true }) },
  {
    id: "helper",
    name: "Helping a family member",
    description: "Filling this in for someone else? Plain words and one question at a time, so you can go through it together.",
    icon: "hand-helping",
    needs: needs({ plainWords: true, oneStep: true }),
  },
];

export function profileById(id: ProfileId): Profile {
  return PROFILES.find((p) => p.id === id)!;
}

/** The profile whose needs match exactly, if any (to highlight it). */
export function matchingProfile(n: Needs): Profile | null {
  return PROFILES.find((p) => sameNeeds(p.needs, n)) ?? null;
}

/** Picking a profile sets the needs (a fresh copy) and nothing else. */
export function applyProfile(id: ProfileId): Needs {
  return { ...profileById(id).needs };
}
