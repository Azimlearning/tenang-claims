/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-03
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { STATUSES, TRANSITIONS, checkTransition, availableMoves, type Status } from "./status";

const officer = { id: "u-meiling", role: "officer" as const };
const otherOfficer = { id: "u-daniel", role: "officer" as const };
const owner = { id: "u-ahmad", role: "claimant" as const };
const stranger = { id: "u-aina", role: "claimant" as const };

const claimIn = (status: Status) => ({ status, claimantId: "u-ahmad", assigneeId: status === "submitted" ? null : "u-meiling" });

// The 5 allowed moves from docs/BRIEF.md §5, with the actor allowed to make them.
const ALLOWED: Array<[Status, Status, typeof officer | typeof owner]> = [
  ["submitted", "in_review", officer],
  ["in_review", "info_requested", officer],
  ["info_requested", "in_review", owner],
  ["in_review", "approved", officer],
  ["in_review", "rejected", officer],
];

describe("transition table", () => {
  it("has exactly the 5 moves in the brief", () => {
    expect(TRANSITIONS.map((t) => `${t.from}>${t.to}`).sort()).toEqual(ALLOWED.map(([f, t]) => `${f}>${t}`).sort());
  });

  it.each(ALLOWED)("allows %s -> %s for the right actor", (from, to, actor) => {
    expect(checkTransition(claimIn(from), to, actor, "because").ok).toBe(true);
  });

  // Every other ordered pair (20 of 25) is refused with 409, whoever asks.
  const allowedKeys = new Set(ALLOWED.map(([f, t]) => `${f}>${t}`));
  const refused = STATUSES.flatMap((from) => STATUSES.map((to) => [from, to] as [Status, Status])).filter(
    ([f, t]) => !allowedKeys.has(`${f}>${t}`),
  );
  it("refuses 20 pairs", () => expect(refused).toHaveLength(20));
  it.each(refused)("refuses %s -> %s with 409", (from, to) => {
    for (const actor of [officer, owner]) {
      const r = checkTransition(claimIn(from), to, actor, "because");
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.code).toBe(409);
    }
  });

  it("blocks Submitted straight to Approved", () => {
    const r = checkTransition(claimIn("submitted"), "approved", officer, "looks fine");
    expect(r).toMatchObject({ ok: false, code: 409 });
  });

  it("blocks Info Requested straight to Approved (claimant must answer first)", () => {
    expect(checkTransition(claimIn("info_requested"), "approved", officer, "ok")).toMatchObject({ ok: false, code: 409 });
  });
});

describe("who may move (403)", () => {
  it("a claimant cannot take a claim on or approve", () => {
    expect(checkTransition(claimIn("submitted"), "in_review", owner, null)).toMatchObject({ ok: false, code: 403 });
    expect(checkTransition(claimIn("in_review"), "approved", owner, "x")).toMatchObject({ ok: false, code: 403 });
  });
  it("only the assignee can approve, reject or request info", () => {
    for (const to of ["approved", "rejected", "info_requested"] as Status[]) {
      expect(checkTransition(claimIn("in_review"), to, otherOfficer, "x")).toMatchObject({ ok: false, code: 403 });
    }
  });
  it("only the owning claimant can answer", () => {
    expect(checkTransition(claimIn("info_requested"), "in_review", stranger, "x")).toMatchObject({ ok: false, code: 403 });
    expect(checkTransition(claimIn("info_requested"), "in_review", officer, "x")).toMatchObject({ ok: false, code: 403 });
  });
});

describe("reasons (400)", () => {
  it("taking a claim on needs no reason", () => {
    expect(checkTransition(claimIn("submitted"), "in_review", officer, "").ok).toBe(true);
  });
  it.each([
    ["in_review", "info_requested", officer],
    ["info_requested", "in_review", owner],
    ["in_review", "approved", officer],
    ["in_review", "rejected", officer],
  ] as Array<[Status, Status, typeof officer]>)("%s -> %s needs a reason", (from, to, actor) => {
    expect(checkTransition(claimIn(from), to, actor, "   ")).toMatchObject({ ok: false, code: 400 });
  });
});

describe("availableMoves", () => {
  it("terminal states have no moves", () => {
    expect(availableMoves(claimIn("approved"), officer)).toEqual([]);
    expect(availableMoves(claimIn("rejected"), owner)).toEqual([]);
  });
  it("assignee in review can request info, approve, reject", () => {
    expect(availableMoves(claimIn("in_review"), officer).map((t) => t.to).sort()).toEqual(["approved", "info_requested", "rejected"]);
  });
});

describe("manager role", () => {
  const manager = { id: "u-farah", role: "manager" as const };

  it.each(ALLOWED)("refuses a manager for %s -> %s with 403", (from, to) => {
    const r = checkTransition(claimIn(from), to, manager, "because");
    expect(r).toMatchObject({ ok: false, code: 403 });
  });

  it("still returns 409 for an impossible jump, whoever asks", () => {
    expect(checkTransition(claimIn("submitted"), "approved", manager, "x")).toMatchObject({ ok: false, code: 409 });
  });

  it("offers a manager no moves in any status", () => {
    for (const s of STATUSES) expect(availableMoves(claimIn(s), manager)).toEqual([]);
  });
});
