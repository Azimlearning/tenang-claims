/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "../core/types";
import { DEFAULT_NEEDS } from "../core/types";
import { checkTransition } from "../core/status";
import { makeClaim } from "../genui/testkit";

const currentUser = vi.hoisted(() => vi.fn());
vi.mock("./session", () => ({ currentUser }));

import { HttpError, canRead, requireOwnerOrOfficer, requireRole, requireUser } from "./guard";

const user = (id: string, role: User["role"]): User => ({ id, name: id, role, needs: DEFAULT_NEEDS });
const ahmad = user("u-ahmad", "claimant");
const aina = user("u-aina", "claimant");
const mei = user("u-meiling", "officer");
const claim = makeClaim("in_review"); // Ahmad's claim, assigned to Mei Ling

const status = (fn: () => unknown) => {
  try { fn(); } catch (e) { return (e as HttpError).status; }
  return 200;
};

describe("canRead", () => {
  it("officers read everything; claimants only their own", () => {
    expect(canRead(mei, claim)).toBe(true);
    expect(canRead(ahmad, claim)).toBe(true);
    expect(canRead(aina, claim)).toBe(false);
  });
});

describe("manager reads", () => {
  const farah = user("u-farah", "manager");
  it("a manager can read any claim but is not an officer", () => {
    expect(canRead(farah, claim)).toBe(true);
    expect(requireOwnerOrOfficer(farah, claim)).toBe(claim);
  });
});

describe("requireOwnerOrOfficer", () => {
  it("lets the owner and any officer through", () => {
    expect(requireOwnerOrOfficer(ahmad, claim)).toBe(claim);
    expect(requireOwnerOrOfficer(mei, claim)).toBe(claim);
  });
  it("a claimant reading another's claim → 403", () => expect(status(() => requireOwnerOrOfficer(aina, claim))).toBe(403));
  it("a missing claim → 404", () => expect(status(() => requireOwnerOrOfficer(aina, null))).toBe(404));
});

describe("claimant cannot approve (403 from the state machine)", () => {
  const ref = { status: claim.status, claimantId: claim.claimantId, assigneeId: claim.assigneeId };
  it("owner approving their own claim", () => expect(checkTransition(ref, "approved", { id: ahmad.id, role: "claimant" }, "please")).toMatchObject({ ok: false, code: 403 }));
  it("another claimant approving", () => expect(checkTransition(ref, "approved", { id: aina.id, role: "claimant" }, "please")).toMatchObject({ ok: false, code: 403 }));
});

describe("requireUser / requireRole", () => {
  beforeEach(() => currentUser.mockReset());
  it("no session → 401", async () => {
    currentUser.mockResolvedValue(null);
    await expect(requireUser()).rejects.toMatchObject({ status: 401 });
    await expect(requireRole("officer")).rejects.toMatchObject({ status: 401 });
  });
  it("wrong role → 403", async () => {
    currentUser.mockResolvedValue(ahmad);
    await expect(requireRole("officer")).rejects.toMatchObject({ status: 403 });
    currentUser.mockResolvedValue(mei);
    await expect(requireRole("claimant")).rejects.toMatchObject({ status: 403 });
  });
  it("right role → the user", async () => {
    currentUser.mockResolvedValue(mei);
    await expect(requireRole("officer")).resolves.toBe(mei);
  });
});
