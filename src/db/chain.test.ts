/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-11
 * Human review: — — (pending)
 */
import { describe, it, expect, beforeEach } from "vitest";
import { Store } from "./store";
import { DEFAULT_NEEDS, type User } from "../core/types";

// Integration test on a real in-memory SQLite store: hashes are written by the store, then verified.

const claimant: User = { id: "u-c", name: "Claimant", role: "claimant", needs: DEFAULT_NEEDS };
const officer: User = { id: "u-o", name: "Officer", role: "officer", needs: DEFAULT_NEEDS };
const now = new Date("2026-12-15T02:00:00Z");

let store: Store;
let claimId: string;

beforeEach(() => {
  process.env.HISTORY_HMAC_KEY = "test-history-key";
  store = new Store(":memory:");
  store.insertUser(claimant);
  store.insertUser(officer);
  const c = store.createClaim(
    { what: "collision", incidentAt: now.toISOString(), location: "Test road", description: "Test", plate: "TST 1",
      injured: false, drivable: true, policeReportFiled: false, estimatedSen: null },
    claimant, now,
  );
  claimId = c.id;
  store.changeStatus(claimId, "in_review", { id: officer.id, role: "officer" }, null, now);
  store.changeStatus(claimId, "info_requested", { id: officer.id, role: "officer" }, "Send a photo", now);
});

describe("history hash chain (D-24)", () => {
  it("verifies a clean chain", () => {
    const r = store.verifyChain(claimId);
    expect(r.ok).toBe(true);
    expect(r.checked).toBe(3);
    expect(r.legacy).toBe(0);
  });

  it("detects an edited reason", () => {
    store.db.prepare("UPDATE history SET reason = 'changed later' WHERE claim_id = ? AND to_status = 'info_requested'").run(claimId);
    const r = store.verifyChain(claimId);
    expect(r.ok).toBe(false);
    expect(r.brokenAtId).not.toBeNull();
  });

  it("detects a deleted row", () => {
    store.db.prepare("DELETE FROM history WHERE claim_id = ? AND to_status = 'in_review'").run(claimId);
    expect(store.verifyChain(claimId).ok).toBe(false);
  });

  it("detects a changed status", () => {
    store.db.prepare("UPDATE history SET to_status = 'approved' WHERE claim_id = ? AND to_status = 'in_review'").run(claimId);
    expect(store.verifyChain(claimId).ok).toBe(false);
  });
});

describe("login event chain (D-24)", () => {
  it("verifies a clean login log", () => {
    store.recordAuthEvent("u-c", "u-c", "login_ok");
    store.recordAuthEvent("nobody", null, "login_failed");
    expect(store.verifyAuthChain().ok).toBe(true);
  });

  it("detects an edited login record", () => {
    store.recordAuthEvent("u-c", "u-c", "login_failed");
    store.db.prepare("UPDATE auth_events SET event = 'login_ok'").run();
    expect(store.verifyAuthChain().ok).toBe(false);
  });
});

describe("passwords (D-23)", () => {
  it("stores only a hash and returns null for users without one", () => {
    expect(store.getPasswordHash("u-c")).toBeNull();
    store.ensurePasswords("demo1234");
    const h = store.getPasswordHash("u-c");
    expect(h).toMatch(/^scrypt\$/);
    expect(h).not.toContain("demo1234");
  });
});
