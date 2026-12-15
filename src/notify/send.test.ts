/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../db/seed";
import { Store } from "../db/store";
import { notifyClaimReceived, notifyReassigned, notifyStatusChange } from "./events";
import { listForClaim, MAX_ATTEMPTS } from "./outbox";
import { sendPending } from "./send";
import { consoleMailer, mailerFromEnv, smtpConfigFromEnv, type Mailer } from "./transport";

const NOW = new Date("2026-12-15T04:00:00Z");
const now = () => NOW;
const MEI = { id: "meiling", role: "officer" as const };
const AINA = { id: "aina", role: "claimant" as const };

let store: Store;
beforeEach(() => {
  store = new Store(":memory:");
  seed(store, NOW);
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

function fakeMailer(fail = false): Mailer & { sent: string[] } {
  const sent: string[] = [];
  return {
    kind: "smtp",
    sent,
    async send(row) {
      if (fail) throw new Error("connect ECONNREFUSED");
      sent.push(`${row.to}|${row.subject}`);
    },
  };
}

function newClaim() {
  return store.createClaim(
    { what: "hit_while_parked", incidentAt: "2026-12-15T01:00:00Z", location: "Test car park", description: "Bumper dented.", plate: "TST 1", injured: false, drivable: true, policeReportFiled: true, estimatedSen: 50000 },
    store.getUser("aina")!,
    NOW,
  );
}

/** Run one move the way the transition route does: store first, then notify. */
function move(id: string, to: Parameters<Store["changeStatus"]>[1], actor: typeof MEI | typeof AINA, reason: string | null) {
  const before = store.getClaim(id)!;
  const r = store.changeStatus(id, to, actor, reason, NOW);
  if (!r.ok) throw new Error(r.message);
  return notifyStatusChange(store, before, r.claim, actor.id, reason, NOW);
}

describe("seed", () => {
  it("queues no emails: the seed uses changeStatus but never the notify hooks", () => {
    for (const c of store.listClaims()) expect(listForClaim(store.db, c.id)).toHaveLength(0);
  });
});

describe("full flow", () => {
  it("emails the right person at every step and sends each email once", async () => {
    const claim = newClaim();
    notifyClaimReceived(store, claim, NOW);
    move(claim.id, "in_review", MEI, null);
    move(claim.id, "info_requested", MEI, "Please send a photo of the other car.");
    move(claim.id, "in_review", AINA, "Photo attached.");
    move(claim.id, "approved", MEI, "Damage matches the photos.");

    const rows = listForClaim(store.db, claim.id);
    expect(rows.map((r) => [r.kind, r.to])).toEqual([
      ["received", "aina@example.test"],
      ["in_review", "aina@example.test"],
      ["info_requested", "aina@example.test"],
      ["answered", "meiling@example.test"],
      ["approved", "aina@example.test"],
    ]);

    const mailer = fakeMailer();
    expect(await sendPending(store.db, mailer, now)).toEqual({ sent: 5, logged: 0, failed: 0 });
    expect(listForClaim(store.db, claim.id).every((r) => r.status === "sent" && r.sentAt)).toBe(true);
    // a second flush has nothing left to send
    expect(await sendPending(store.db, mailer, now)).toEqual({ sent: 0, logged: 0, failed: 0 });
    expect(mailer.sent).toHaveLength(5);
  });

  it("queues nothing when the move is refused", () => {
    const claim = newClaim();
    const r = store.changeStatus(claim.id, "approved", MEI, "skip review", NOW);
    expect(r.ok).toBe(false);
    expect(listForClaim(store.db, claim.id)).toHaveLength(0);
  });

  it("emails the new officer on reassign, not the claimant or the manager", () => {
    const claim = newClaim();
    move(claim.id, "in_review", MEI, null);
    const r = store.reassign(claim.id, "daniel", "Mei Ling is on leave.", { id: "farah", role: "manager" });
    if (!r.ok) throw new Error(r.message);
    notifyReassigned(store, r.claim, "farah", "Mei Ling is on leave.", NOW);
    const last = listForClaim(store.db, claim.id).at(-1)!;
    expect(last.kind).toBe("reassigned");
    expect(last.to).toBe("daniel@example.test");
    expect(last.text).toContain("Manager Farah assigned this claim to you");
  });
});

describe("sendPending", () => {
  it("marks rows logged with the console mailer", async () => {
    const claim = newClaim();
    notifyClaimReceived(store, claim, NOW);
    expect(await sendPending(store.db, consoleMailer, now)).toEqual({ sent: 0, logged: 1, failed: 0 });
    expect(listForClaim(store.db, claim.id)[0].status).toBe("logged");
  });

  it("never throws when the mail server is down; records the error and retries up to the limit", async () => {
    const claim = newClaim();
    notifyClaimReceived(store, claim, NOW);
    const down = fakeMailer(true);
    for (let i = 0; i < MAX_ATTEMPTS + 2; i++) await expect(sendPending(store.db, down, now)).resolves.toBeDefined();
    const row = listForClaim(store.db, claim.id)[0];
    expect(row.status).toBe("failed");
    expect(row.attempts).toBe(MAX_ATTEMPTS);
    expect(row.error).toContain("ECONNREFUSED");
    // status change itself was untouched
    expect(store.getClaim(claim.id)!.status).toBe("submitted");
  });

  it("recovers on a later flush once the server is back", async () => {
    const claim = newClaim();
    notifyClaimReceived(store, claim, NOW);
    await sendPending(store.db, fakeMailer(true), now);
    const ok = fakeMailer();
    expect(await sendPending(store.db, ok, now)).toEqual({ sent: 1, logged: 0, failed: 0 });
    expect(listForClaim(store.db, claim.id)[0].status).toBe("sent");
  });
});

describe("transport config", () => {
  it("falls back to the console mailer when credentials are missing", () => {
    expect(smtpConfigFromEnv({})).toBeNull();
    expect(smtpConfigFromEnv({ MAILTRAP_SMTP_USER: "u" })).toBeNull();
    expect(mailerFromEnv({}).kind).toBe("console");
  });
  it("defaults to the Mailtrap sandbox host and port", () => {
    expect(smtpConfigFromEnv({ MAILTRAP_SMTP_USER: "u", MAILTRAP_SMTP_PASS: "p" })).toMatchObject({
      host: "sandbox.smtp.mailtrap.io", port: 2525,
    });
    expect(mailerFromEnv({ MAILTRAP_SMTP_USER: "u", MAILTRAP_SMTP_PASS: "p" }).kind).toBe("smtp");
  });
});
