/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending)
 */

// Keyword safety net, idea carried over from the practice repo (D-16): rules may RAISE urgency, never lower it.
// Applied when a claim is submitted: the stored flags are (what the claimant ticked) OR (what the keywords say).

const INJURY = [/\binjur/i, /\bhospital/i, /\bambulance/i, /\bbleed/i, /\bunconscious/i, /\bfracture|\bbroken (leg|arm|bone)/i];
const NOT_DRIVABLE = [/\btow(ed|ing)?\b/i, /\bwrite-?off\b|\bwritten off\b/i, /\btotal loss\b/i, /\bcan'?t (drive|start)\b|\bcannot (drive|start)\b/i, /\bnot drivable\b/i, /\bfire\b/i];

export interface KeywordResult {
  injured: boolean;
  notDrivable: boolean;
  /** The words that matched, for the reason chips. */
  matched: string[];
}

export function scanKeywords(text: string): KeywordResult {
  const matched: string[] = [];
  const hit = (patterns: RegExp[]) =>
    patterns.some((p) => {
      const m = text.match(p);
      if (m) matched.push(m[0].toLowerCase());
      return !!m;
    });
  const injured = hit(INJURY);
  const notDrivable = hit(NOT_DRIVABLE);
  return { injured, notDrivable, matched: [...new Set(matched)] };
}

/** Raise-only merge: a keyword can turn a flag on, never off. */
export function raiseFlags(form: { injured: boolean; drivable: boolean }, kw: KeywordResult) {
  return { injured: form.injured || kw.injured, drivable: form.drivable && !kw.notDrivable };
}
