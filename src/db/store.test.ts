/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOUR_MS } from "../core/clock";
import { STATUSES } from "../core/status";
import { seed, SEED_USERS } from "./seed";
import { Store } from "./store";

const NOW = new Date("2026-12-15T04:00:00Z");
const MEI = { id: "meiling", role: "officer" as const };
const DANIEL = { id: "daniel", role: "officer" as const };
const AINA = { id: "aina", role: "claimant" as const };
const FARAH = { id: "farah", role: "manager" as const };

let store: Store;
beforeEach(() => {
  store = new Store(":memory:");
  seed(store, NOW);
});
afterEach(() => vi.restoreAllMocks());

const historyCount = (id: string) => store.getHistory(id).length;

describe("seed", () => {
  it("loads 14 claims (12 car, 2 home) and 5 users", () => {
    expect(store.listClaims()).toHaveLength(14);
    expect(store.listClaims().filter((c) => c.line === "property")).toHaveLength(2);
    expect(store.listUsers()).toHaveLength(5);
    expect(store.listUsers().map((u) => u.id).sort()).toEqual(SEED_USERS.map((u) => u.id).sort());
  });
  it("covers every status", () => {
    const seen = new Set(store.listClaims().map((c) => c.status));
    for (const s of STATUSES) expect(seen.has(s), s).toBe(true);
  });
  it("every claim has a history that starts at Submitted and ends at its status", () => {
    for (const c of store.listClaims()) {
      const h = store.getHistory(c.id);
      expect(h[0]).toMatchObject({ fromStatus: null, toStatus: "submitted" });
      expect(h.at(-1)!.toStatus).toBe(c.status);
    }
  });
});

describe("changeStatus", () => {
  it("TN-1001 take-on: sets the assignee and writes exactly one history row", () => {
    const before = historyCount("TN-1001");
    const r = store.changeStatus("TN-1001", "in_review", MEI, null, NOW);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.claim).toMatchObject({ status: "in_review", assigneeId: "meiling", updatedAt: NOW.toISOString() });
    expect(historyCount("TN-1001")).toBe(before + 1);
    expect(store.getHistory("TN-1001").at(-1)).toMatchObject({ actorId: "meiling", fromStatus: "submitted", toStatus: "in_review", at: NOW.toISOString() });
  });

  it("illegal jump (Submitted → Approved) is 409 and adds NO history row", () => {
    const before = store.getClaim("TN-1001")!;
    const n = historyCount("TN-1001");
    const r = store.changeStatus("TN-1001", "approved", MEI, "looks fine", NOW);
    expect(r).toMatchObject({ ok: false, code: 409 });
    expect(historyCount("TN-1001")).toBe(n);
    expect(store.getClaim("TN-1001")).toEqual(before);
  });

  it("403, 400 and 404 also leave no trace", () => {
    store.changeStatus("TN-1001", "in_review", MEI, null, NOW);
    const n = historyCount("TN-1001");
    expect(store.changeStatus("TN-1001", "approved", DANIEL, "x", NOW)).toMatchObject({ ok: false, code: 403 }); // not the assignee
    expect(store.changeStatus("TN-1001", "approved", AINA, "x", NOW)).toMatchObject({ ok: false, code: 403 }); // claimant
    expect(store.changeStatus("TN-1001", "approved", MEI, "  ", NOW)).toMatchObject({ ok: false, code: 400 }); // no reason
    expect(store.changeStatus("TN-9999", "in_review", MEI, null, NOW)).toMatchObject({ ok: false, code: 404 });
    expect(historyCount("TN-1001")).toBe(n);
    expect(store.getClaim("TN-1001")!.status).toBe("in_review");
  });

  it("claim + history are one transaction: a failure after the claim UPDATE rolls the UPDATE back", () => {
    store.changeStatus("TN-1001", "in_review", MEI, null, NOW);
    const before = store.getClaim("TN-1001")!;
    const n = historyCount("TN-1001");

    // Simulate a crash at the history INSERT, i.e. AFTER the claim row was already updated inside the tx.
    const realPrepare = store.db.prepare.bind(store.db);
    vi.spyOn(store.db, "prepare").mockImplementation(((sql: string) => {
      if (sql.startsWith("INSERT INTO history")) throw new Error("disk full");
      return realPrepare(sql);
    }) as typeof store.db.prepare);

    expect(() => store.changeStatus("TN-1001", "approved", MEI, "ok", new Date(NOW.getTime() + HOUR_MS))).toThrow("disk full");
    vi.restoreAllMocks();

    expect(store.getClaim("TN-1001")).toEqual(before); // status, assignee and updatedAt all unchanged
    expect(historyCount("TN-1001")).toBe(n);
    // And no transaction is left open: the next change works.
    expect(store.changeStatus("TN-1001", "approved", MEI, "ok", NOW).ok).toBe(true);
  });

  it("claimant answers an info request and the claim goes back to the same assignee", () => {
    store.changeStatus("TN-1001", "in_review", MEI, null, NOW);
    store.changeStatus("TN-1001", "info_requested", MEI, "Which workshop?", NOW);
    const r = store.changeStatus("TN-1001", "in_review", AINA, "Subang Jaya", NOW);
    expect(r.ok && r.claim.assigneeId).toBe("meiling");
    expect(store.changeStatus("TN-1001", "approved", MEI, "Fine.", NOW).ok).toBe(true);
    expect(store.getHistory("TN-1001").map((h) => h.toStatus)).toEqual(["submitted", "in_review", "info_requested", "in_review", "approved"]);
  });
});

describe("createClaim", () => {
  const input = (over: Record<string, unknown> = {}) => ({
    what: "collision" as const, incidentAt: "2026-12-14T10:00:00.000Z", location: "Jalan Test", description: "Minor bump.",
    plate: "ZZZ 9001", injured: false, drivable: true, policeReportFiled: false, estimatedSen: null, ...over,
  });
  const aina = SEED_USERS.find((u) => u.id === "aina")!;
  let fresh: Store;
  beforeEach(() => {
    fresh = new Store(":memory:");
    SEED_USERS.forEach((u) => fresh.insertUser(u));
  });

  it("starts Submitted, unassigned, with a first history row and sequential ids", () => {
    const a = fresh.createClaim(input(), aina, NOW);
    const b = fresh.createClaim(input({ plate: "ZZZ 9002" }), aina, NOW);
    expect([a.id, b.id]).toEqual(["TN-1001", "TN-1002"]);
    expect(a).toMatchObject({ status: "submitted", assigneeId: null, claimantId: "aina", updatedAt: NOW.toISOString() });
    expect(fresh.getHistory(a.id)).toHaveLength(1);
  });

  it("flags a duplicate: same plate (ignoring case and spaces) on the same Malaysia date", () => {
    const first = fresh.createClaim(input(), aina, NOW);
    expect(first.duplicateOf).toBeNull();
    const dup = fresh.createClaim(input({ plate: "zzz9001", incidentAt: "2026-12-14T11:30:00.000Z" }), aina, NOW);
    expect(dup.duplicateOf).toBe(first.id);
  });
  it("does not flag a different day or a different plate", () => {
    fresh.createClaim(input(), aina, NOW);
    expect(fresh.createClaim(input({ incidentAt: "2026-12-12T10:00:00.000Z" }), aina, NOW).duplicateOf).toBeNull();
    expect(fresh.createClaim(input({ plate: "ZZZ 0000" }), aina, NOW).duplicateOf).toBeNull();
  });
  describe("home (property) claims, D-30", () => {
    const home = (over: Record<string, unknown> = {}) => input({
      line: "property", what: "break_in", plate: "", address: "No. 12, Jalan Setia 3/4, Setia Alam", drivable: false, ...over,
    });
    it("stores the address, not a plate, and treats the home as drivable", () => {
      const c = fresh.createClaim(home(), aina, NOW);
      expect(c).toMatchObject({ line: "property", address: "No. 12, Jalan Setia 3/4, Setia Alam", plate: "", drivable: true });
    });
    it("flags a duplicate by address (ignoring case and spaces) on the same Malaysia date", () => {
      const first = fresh.createClaim(home(), aina, NOW);
      const dup = fresh.createClaim(home({ address: "  no. 12, jalan setia 3/4, setia alam ", incidentAt: "2026-12-14T11:30:00.000Z" }), aina, NOW);
      expect(dup.duplicateOf).toBe(first.id);
    });
    it("does not match a car claim's plate with a home claim, or a home address with a car", () => {
      fresh.createClaim(input({ plate: "ZZZ 9001" }), aina, NOW);
      expect(fresh.createClaim(home({ address: "ZZZ 9001" }), aina, NOW).duplicateOf).toBeNull();
      fresh.createClaim(home(), aina, NOW);
      expect(fresh.createClaim(input({ plate: "No. 12" }), aina, NOW).duplicateOf).toBeNull();
    });
    it("a fire keyword does not change a home claim's drivable flag, but still does for a car", () => {
      const fire = "A house fire started in the kitchen.";
      expect(fresh.createClaim(home({ what: "house_fire", description: fire }), aina, NOW).drivable).toBe(true);
      expect(fresh.createClaim(input({ description: "Car caught fire." }), aina, NOW).drivable).toBe(false);
    });
  });

  it("uses Malaysia time for 'same date': 23:00Z and 01:00Z next day are the same MYT day", () => {
    const first = fresh.createClaim(input({ incidentAt: "2026-12-13T17:00:00.000Z" }), aina, NOW); // 14 Dec 01:00 MYT
    expect(fresh.createClaim(input({ incidentAt: "2026-12-14T10:00:00.000Z" }), aina, NOW).duplicateOf).toBe(first.id);
  });

  it("keyword safety net raises flags on create", () => {
    const c = fresh.createClaim(input({ description: "Passenger taken to hospital and the car was towed." }), aina, NOW);
    expect(c).toMatchObject({ injured: true, drivable: false });
    expect(c.keywordHits).toEqual(expect.arrayContaining(["hospital"]));
  });
  it("keywords never lower what the claimant ticked", () => {
    const c = fresh.createClaim(input({ injured: true, drivable: false, description: "Small scratch." }), aina, NOW);
    expect(c).toMatchObject({ injured: true, drivable: false, keywordHits: [] });
  });
});

describe("small repository helpers", () => {
  it("needs, police report, AI hint and clock offset round-trip", () => {
    store.setNeeds("aina", { bigText: true, oneStep: false, pictures: false, hurry: false });
    expect(store.getUser("aina")!.needs.bigText).toBe(true);
    store.setPoliceReportFiled("TN-1001", true);
    expect(store.getClaim("TN-1001")!.policeReportFiled).toBe(true);
    const hint = { suggestedPriority: "high" as const, summary: "s", missingInfo: [], confidence: 0.5, source: "mock" as const, needsReview: true };
    store.setAiHint("TN-1001", hint);
    expect(store.getClaim("TN-1001")!.aiHint).toEqual(hint);
    store.setClockOffsetMs(3 * HOUR_MS);
    expect(store.clockOffsetMs()).toBe(3 * HOUR_MS);
    expect(store.clock().now().getTime() - Date.now()).toBeGreaterThan(3 * HOUR_MS - 5000);
  });
  it("listClaimsFor returns only that claimant's claims", () => {
    expect(store.listClaimsFor("ahmad").every((c) => c.claimantId === "ahmad")).toBe(true);
    expect(store.listClaimsFor("ahmad").length + store.listClaimsFor("aina").length).toBe(14);
  });
});

describe("reassign (manager only)", () => {
  const LATER = new Date(NOW.getTime() + 5 * HOUR_MS);
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(LATER); // store.clock() = system time + offset, so reassign() stamps LATER
  });
  afterEach(() => vi.useRealTimers());
  // TN-1005 is In Review, handled by Mei Ling. TN-1001 is Submitted and unassigned. TN-1007 is Approved.
  it("moves the claim, keeps updatedAt (waiting clock), and writes ONE internal history row in one transaction", () => {
    const before = historyCount("TN-1005");
    const r = store.reassign("TN-1005", "daniel", "Mei Ling is out this week", FARAH);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.claim.assigneeId).toBe("daniel");
    expect(r.claim.status).toBe("in_review");
    expect(r.claim.updatedAt).not.toBe(LATER.toISOString());
    expect(store.verifyChain("TN-1005").ok).toBe(true);
    const all = store.getHistory("TN-1005", true);
    expect(all).toHaveLength(before + 1);
    expect(all.at(-1)).toMatchObject({ kind: "reassign", actorId: "farah", fromStatus: "in_review", toStatus: "in_review" });
    expect(all.at(-1)!.reason).toBe("Reassigned from Officer Mei Ling to Officer Daniel. Reason: Mei Ling is out this week");
    // Claimant-facing history never includes it.
    expect(store.getHistory("TN-1005")).toHaveLength(before);
  });
  it("can assign an unassigned open claim", () => {
    const r = store.reassign("TN-1001", "meiling", "High urgency, nobody has it", FARAH);
    expect(r).toMatchObject({ ok: true });
    expect(store.getHistory("TN-1001", true).at(-1)!.reason).toBe("Assigned to Officer Mei Ling. Reason: High urgency, nobody has it");
  });
  it("refuses with the right code and leaves no trace", () => {
    const n = store.getHistory("TN-1005", true).length;
    expect(store.reassign("TN-1005", "daniel", "x", MEI)).toMatchObject({ ok: false, code: 403 });
    expect(store.reassign("TN-1005", "daniel", "   ", FARAH)).toMatchObject({ ok: false, code: 400 });
    expect(store.reassign("TN-1005", "aina", "x", FARAH)).toMatchObject({ ok: false, code: 400 });
    expect(store.reassign("TN-1005", "u-nobody", "x", FARAH)).toMatchObject({ ok: false, code: 400 });
    expect(store.reassign("TN-1005", "meiling", "x", FARAH)).toMatchObject({ ok: false, code: 400 });
    expect(store.reassign("TN-1007", "daniel", "x", FARAH)).toMatchObject({ ok: false, code: 409 });
    expect(store.reassign("TN-9999", "daniel", "x", FARAH)).toMatchObject({ ok: false, code: 404 });
    expect(store.getHistory("TN-1005", true)).toHaveLength(n);
    expect(store.getClaim("TN-1005")!.assigneeId).toBe("meiling");
  });
  it("a manager cannot move a claim's status", () => {
    expect(store.changeStatus("TN-1001", "in_review", FARAH, null, NOW)).toMatchObject({ ok: false, code: 403 });
  });
  it("the seed gives the manager something to escalate", () => {
    const now = NOW.getTime();
    const open = store.listClaims().filter((c) => c.status === "submitted" || c.status === "in_review");
    expect(open.some((c) => !c.assigneeId && c.injured)).toBe(true);
    expect(open.some((c) => now - new Date(c.updatedAt).getTime() > 3 * 24 * HOUR_MS)).toBe(true);
  });
});

describe("photos (D-37)", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  it("stores, lists and returns a photo for its claim only", () => {
    const saved = store.addPhoto("TN-1001", "image/png", png, "aina");
    if ("error" in saved) throw new Error(saved.error);
    expect(store.listPhotos("TN-1001")).toHaveLength(1);
    expect(store.getPhoto("TN-1001", saved.id)?.mime).toBe("image/png");
    expect(store.getPhoto("TN-1002", saved.id)).toBeNull(); // a photo id never leaks across claims
  });
  it("refuses a 7th photo", () => {
    for (let i = 0; i < 6; i++) expect("error" in store.addPhoto("TN-1001", "image/png", png, "aina")).toBe(false);
    expect(store.addPhoto("TN-1001", "image/png", png, "aina")).toMatchObject({ error: expect.stringContaining("at most 6") });
  });
});

describe("markUrgent (D-31)", () => {
  const owner = { id: "aina", role: "claimant" as const };
  it("only the owner, only while open; 'someone is hurt' raises the injured flag", () => {
    const c = store.listClaims().find((x) => x.claimantId === "aina" && !x.injured && x.status !== "approved" && x.status !== "rejected")!;
    expect(store.markUrgent(c.id, "stranded", null, { id: "ahmad", role: "claimant" })).toMatchObject({ ok: false, code: 403 });
    expect(store.markUrgent(c.id, "stranded", null, { id: "meiling", role: "officer" })).toMatchObject({ ok: false, code: 403 });
    const r = store.markUrgent(c.id, "someone_hurt", "My father feels faint", owner);
    expect(r).toMatchObject({ ok: true, claim: { claimantUrgent: true, urgentReason: "someone_hurt", injured: true } });
  });
});

describe("policies (D-38)", () => {
  const AHMAD = { id: "ahmad", name: "Pakcik Ahmad", role: "claimant" as const, needs: SEED_USERS[0].needs };
  const input = { what: "collision" as const, incidentAt: "2026-12-15T01:00:00Z", location: "Test Road", description: "Test", injured: false, drivable: true, policeReportFiled: true, estimatedSen: null };
  it("seeds policies and links the seed claims by claimant + plate or address", () => {
    expect(store.listPolicies("ahmad").map((p) => p.id).sort()).toEqual(["pol-ahmad-car", "pol-ahmad-home"]);
    expect(store.getClaim("TN-1002")?.policyId).toBe("pol-ahmad-car");
    expect(store.getClaim("TN-1014")?.policyId).toBe("pol-ahmad-home");
    expect(store.getClaim("TN-1001")?.policyId).toBe("pol-aina-car");
  });
  it("copies the line and plate from the policy and ignores what the caller sends", () => {
    const c = store.createClaim({ ...input, policyId: "pol-ahmad-car", line: "property", plate: "FAKE 1", address: "Somewhere" }, AHMAD, NOW);
    expect(c).toMatchObject({ line: "vehicle", plate: "BKD 2002", address: "", policyId: "pol-ahmad-car" });
  });
  it("refuses a policy that belongs to someone else", () => {
    expect(() => store.createClaim({ ...input, policyId: "pol-aina-car" }, AHMAD, NOW)).toThrow();
  });
  it("backfill links old claims once and leaves unmatched ones alone", () => {
    store.db.exec("UPDATE claims SET policy_id = NULL");
    expect(store.backfillPolicyLinks()).toBeGreaterThan(0);
    expect(store.backfillPolicyLinks()).toBe(0);
    expect(store.getClaim("TN-1005")?.policyId).toBeNull(); // plate WXC 3003 has no policy
  });
});
