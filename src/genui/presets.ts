/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-05
 * Human review: — — (pending: tone of Nyu's lines)
 */
import type { LayoutPlan, PersonaKey, Screen } from "./plan";

// Hand-authored plans per persona (preset mode, the demo default — D-07).
// Nyu's lines carry tone only. They must not contain numbers unless the pins contain them.

export const PRESETS: Record<Screen, Record<PersonaKey, LayoutPlan>> = {
  report: {
    guided: {
      textScale: "large",
      pace: "one-step",
      blocks: [
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
        { component: "TowWarning", slots: { prominence: "banner" } },
        { component: "StepCard", slots: { helperTone: "gentle", picture: true, explainDepth: "detailed" } },
        { component: "DeadlineClock", slots: { which: "police", tone: "calm", size: "large" } },
        { component: "PhotoChecklist", slots: { pictureHints: true } },
      ],
      buddyLines: [
        "Take a slow breath. We will go one small question at a time.",
        "You are doing well. Nothing here is a trick question.",
      ],
    },
    hurry: {
      textScale: "normal",
      pace: "compact",
      blocks: [
        { component: "CompactForm", slots: { grouping: "two-column" } },
        { component: "TowWarning", slots: { prominence: "card" } },
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
      ],
      buddyLines: ["Short version: fill this in, submit, track it here."],
    },
    standard: {
      textScale: "normal",
      pace: "compact",
      blocks: [
        { component: "TowWarning", slots: { prominence: "card" } },
        { component: "CompactForm", slots: { grouping: "single" } },
        { component: "DeadlineClock", slots: { which: "police", tone: "calm", size: "normal" } },
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
      ],
      buddyLines: ["Tell us what happened. We will tell you who has your claim, always."],
    },
  },
  track: {
    guided: {
      textScale: "large",
      pace: "one-step",
      blocks: [
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
        { component: "HolderBadge", slots: { size: "large", emphasis: "strong" } },
        { component: "DeadlineClock", slots: { which: "reply", tone: "calm", size: "large" } },
        { component: "DeadlineClock", slots: { which: "police", tone: "calm", size: "large" } },
        { component: "ClaimTracker", slots: { density: "timeline" } },
        { component: "RouteExplainer", slots: { depth: "detailed" } },
      ],
      buddyLines: ["Here is where your claim is. The big badge shows who is holding it right now."],
    },
    hurry: {
      textScale: "normal",
      pace: "compact",
      blocks: [
        { component: "HolderBadge", slots: { size: "normal", emphasis: "calm" } },
        { component: "ClaimTracker", slots: { density: "dots" } },
        { component: "DeadlineClock", slots: { which: "reply", tone: "urgent", size: "normal" } },
      ],
      buddyLines: ["Status at a glance."],
    },
    standard: {
      textScale: "normal",
      pace: "compact",
      blocks: [
        { component: "HolderBadge", slots: { size: "normal", emphasis: "calm" } },
        { component: "ClaimTracker", slots: { density: "timeline" } },
        { component: "DeadlineClock", slots: { which: "reply", tone: "calm", size: "normal" } },
        { component: "BuddyTip", slots: { mood: "calm", line: 0 } },
      ],
      buddyLines: ["We will always show you who is holding your claim."],
    },
  },
};
