/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending)
 */
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { TERMINAL, checkTransition, type Actor, type Status } from "../core/status";
import { scanKeywords, raiseFlags } from "../core/keywords";
import { offsetClock, type Clock } from "../core/clock";
import { DEFAULT_NEEDS, type AiHint, type Claim, type HistoryRow, type IncidentKind, type Needs, type User } from "../core/types";
import { seed } from "./seed";

// Repository over node:sqlite (D-02). changeStatus() writes the claim row + a history row in ONE transaction (D-05).
// All SQL uses ? parameters — never string-built from user input.

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('claimant','officer','manager')),
  needs_json TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS claims (
  id TEXT PRIMARY KEY, claimant_id TEXT NOT NULL REFERENCES users(id), assignee_id TEXT REFERENCES users(id),
  status TEXT NOT NULL, what TEXT NOT NULL, incident_at TEXT NOT NULL, location TEXT NOT NULL,
  description TEXT NOT NULL, plate TEXT NOT NULL, injured INTEGER NOT NULL, drivable INTEGER NOT NULL,
  police_report_filed INTEGER NOT NULL DEFAULT 0, estimated_sen INTEGER, keyword_hits_json TEXT NOT NULL DEFAULT '[]',
  duplicate_of TEXT, ai_hint_json TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT, claim_id TEXT NOT NULL REFERENCES claims(id), actor_id TEXT NOT NULL,
  from_status TEXT, to_status TEXT NOT NULL, reason TEXT, at TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'status' CHECK (kind IN ('status','reassign'))
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

type Row = Record<string, unknown>;

export class Store {
  readonly db: DatabaseSync;

  constructor(path: string) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec(SCHEMA);
  }

  /** Run fn inside BEGIN/COMMIT; roll back on any error. */
  tx<T>(fn: () => T): T {
    this.db.exec("BEGIN");
    try {
      const out = fn();
      this.db.exec("COMMIT");
      return out;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }

  // ------------------------------------------------------------ clock (demo fast-forward)

  clockOffsetMs(): number {
    const r = this.db.prepare("SELECT value FROM settings WHERE key = 'clock_offset_ms'").get() as Row | undefined;
    return r ? Number(r.value) : 0;
  }
  setClockOffsetMs(ms: number): void {
    this.db.prepare("INSERT INTO settings (key, value) VALUES ('clock_offset_ms', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(String(ms));
  }
  clock(): Clock {
    return offsetClock(this.clockOffsetMs());
  }

  // ------------------------------------------------------------ users

  private toUser(r: Row): User {
    return { id: String(r.id), name: String(r.name), role: r.role as User["role"], needs: { ...DEFAULT_NEEDS, ...JSON.parse(String(r.needs_json || "{}")) } };
  }
  listUsers(): User[] {
    return (this.db.prepare("SELECT * FROM users ORDER BY role, name").all() as Row[]).map((r) => this.toUser(r));
  }
  getUser(id: string): User | null {
    const r = this.db.prepare("SELECT * FROM users WHERE id = ?").get(id) as Row | undefined;
    return r ? this.toUser(r) : null;
  }
  insertUser(u: User): void {
    this.db.prepare("INSERT INTO users (id, name, role, needs_json) VALUES (?, ?, ?, ?)").run(u.id, u.name, u.role, JSON.stringify(u.needs));
  }
  setNeeds(userId: string, needs: Needs): void {
    this.db.prepare("UPDATE users SET needs_json = ? WHERE id = ?").run(JSON.stringify(needs), userId);
  }

  // ------------------------------------------------------------ claims

  private static readonly SELECT = `SELECT c.*, cu.name AS claimant_name, au.name AS assignee_name
    FROM claims c JOIN users cu ON cu.id = c.claimant_id LEFT JOIN users au ON au.id = c.assignee_id`;

  private toClaim(r: Row): Claim {
    return {
      id: String(r.id),
      claimantId: String(r.claimant_id),
      claimantName: String(r.claimant_name),
      assigneeId: (r.assignee_id as string) ?? null,
      assigneeName: (r.assignee_name as string) ?? null,
      status: r.status as Status,
      what: r.what as IncidentKind,
      incidentAt: String(r.incident_at),
      location: String(r.location),
      description: String(r.description),
      plate: String(r.plate),
      injured: !!r.injured,
      drivable: !!r.drivable,
      policeReportFiled: !!r.police_report_filed,
      estimatedSen: r.estimated_sen == null ? null : Number(r.estimated_sen),
      keywordHits: JSON.parse(String(r.keyword_hits_json || "[]")),
      duplicateOf: (r.duplicate_of as string) ?? null,
      aiHint: r.ai_hint_json ? (JSON.parse(String(r.ai_hint_json)) as AiHint) : null,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  }

  getClaim(id: string): Claim | null {
    const r = this.db.prepare(`${Store.SELECT} WHERE c.id = ?`).get(id) as Row | undefined;
    return r ? this.toClaim(r) : null;
  }
  listClaims(): Claim[] {
    return (this.db.prepare(`${Store.SELECT} ORDER BY c.created_at DESC`).all() as Row[]).map((r) => this.toClaim(r));
  }
  listClaimsFor(claimantId: string): Claim[] {
    return (this.db.prepare(`${Store.SELECT} WHERE c.claimant_id = ? ORDER BY c.created_at DESC`).all(claimantId) as Row[]).map((r) => this.toClaim(r));
  }

  /**
   * Status history. Reassignments are staff-only notes, so they are left out unless `includeInternal` is true:
   * claimant screens and pins call this without it and never see them.
   */
  getHistory(claimId: string, includeInternal = false): HistoryRow[] {
    const rows = this.db
      .prepare(
        `SELECT h.*, u.name AS actor_name FROM history h JOIN users u ON u.id = h.actor_id
         WHERE claim_id = ? ${includeInternal ? "" : "AND h.kind = 'status'"} ORDER BY h.id`,
      )
      .all(claimId) as Row[];
    return rows.map((r) => ({
      id: Number(r.id),
      claimId: String(r.claim_id),
      actorId: String(r.actor_id),
      actorName: String(r.actor_name),
      fromStatus: (r.from_status as Status) ?? null,
      toStatus: r.to_status as Status,
      reason: (r.reason as string) ?? null,
      at: String(r.at),
      kind: r.kind as HistoryRow["kind"],
    }));
  }

  private nextClaimId(): string {
    const r = this.db.prepare("SELECT COUNT(*) AS n FROM claims").get() as Row;
    return `TN-${1001 + Number(r.n)}`;
  }

  /** Same plate + same incident date (Malaysia time) as an earlier claim → possible duplicate (practice-repo idea). */
  findDuplicate(plate: string, incidentAt: string, excludeId?: string): string | null {
    const day = (iso: string) => new Date(new Date(iso).getTime() + 8 * 3600_000).toISOString().slice(0, 10);
    const rows = this.db.prepare("SELECT id, incident_at FROM claims WHERE upper(replace(plate,' ','')) = upper(replace(?,' ','')) ORDER BY created_at").all(plate) as Row[];
    const hit = rows.find((r) => r.id !== excludeId && day(String(r.incident_at)) === day(incidentAt));
    return hit ? String(hit.id) : null;
  }

  createClaim(
    input: {
      what: IncidentKind; incidentAt: string; location: string; description: string; plate: string;
      injured: boolean; drivable: boolean; policeReportFiled: boolean; estimatedSen: number | null;
    },
    claimant: User,
    now: Date,
    id?: string,
  ): Claim {
    const kw = scanKeywords(input.description);
    const flags = raiseFlags({ injured: input.injured, drivable: input.drivable }, kw);
    return this.tx(() => {
      const claimId = id ?? this.nextClaimId();
      const dup = this.findDuplicate(input.plate, input.incidentAt);
      const ts = now.toISOString();
      this.db
        .prepare(
          `INSERT INTO claims (id, claimant_id, assignee_id, status, what, incident_at, location, description, plate,
           injured, drivable, police_report_filed, estimated_sen, keyword_hits_json, duplicate_of, created_at, updated_at)
           VALUES (?, ?, NULL, 'submitted', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(claimId, claimant.id, input.what, input.incidentAt, input.location, input.description, input.plate,
          flags.injured ? 1 : 0, flags.drivable ? 1 : 0, input.policeReportFiled ? 1 : 0, input.estimatedSen,
          JSON.stringify(kw.matched), dup, ts, ts);
      this.db.prepare("INSERT INTO history (claim_id, actor_id, from_status, to_status, reason, at) VALUES (?, ?, NULL, 'submitted', ?, ?)")
        .run(claimId, claimant.id, "Claim reported", ts);
      return this.getClaim(claimId)!;
    });
  }

  /**
   * The only way a status changes. Checks the transition table, then writes claim + history in one transaction.
   */
  changeStatus(claimId: string, to: Status, actor: Actor, reason: string | null, now: Date):
    | { ok: true; claim: Claim }
    | { ok: false; code: 400 | 403 | 404 | 409; message: string } {
    return this.tx(() => {
      const claim = this.getClaim(claimId);
      if (!claim) return { ok: false as const, code: 404 as const, message: "Claim not found." };
      const check = checkTransition(claim, to, actor, reason);
      if (!check.ok) return check;
      const ts = now.toISOString();
      const assignee = claim.status === "submitted" && to === "in_review" ? actor.id : claim.assigneeId;
      this.db.prepare("UPDATE claims SET status = ?, assignee_id = ?, updated_at = ? WHERE id = ?").run(to, assignee, ts, claimId);
      this.db.prepare("INSERT INTO history (claim_id, actor_id, from_status, to_status, reason, at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(claimId, actor.id, claim.status, to, reason?.trim() || null, ts);
      return { ok: true as const, claim: this.getClaim(claimId)! };
    });
  }

  /**
   * A manager moves an open claim to another officer. Writes assignee + updatedAt + a history row in ONE transaction.
   * 403 not a manager, 400 missing reason / target not an officer / same officer, 404, 409 closed claim.
   * Time comes from this store's clock (the demo fast-forward applies), never new Date().
   */
  reassign(claimId: string, toOfficerId: string, reason: string, actor: Actor):
    | { ok: true; claim: Claim }
    | { ok: false; code: 400 | 403 | 404 | 409; message: string } {
    return this.tx(() => {
      if (actor.role !== "manager") return { ok: false as const, code: 403 as const, message: "Only a manager can reassign a claim." };
      const why = reason.trim();
      if (!why) return { ok: false as const, code: 400 as const, message: "A reason is required to reassign a claim." };
      const claim = this.getClaim(claimId);
      if (!claim) return { ok: false as const, code: 404 as const, message: "Claim not found." };
      const target = this.getUser(toOfficerId);
      if (!target || target.role !== "officer") return { ok: false as const, code: 400 as const, message: "The new handler must be a claims officer." };
      if (TERMINAL.includes(claim.status)) return { ok: false as const, code: 409 as const, message: "A closed claim cannot be reassigned." };
      if (claim.assigneeId === target.id) return { ok: false as const, code: 400 as const, message: `${target.name} already handles this claim.` };
      const ts = this.clock().now().toISOString();
      // updated_at is NOT touched: it means "last status change" and drives the claimant's waiting clock (urgency).
      this.db.prepare("UPDATE claims SET assignee_id = ? WHERE id = ?").run(target.id, claimId);
      const note = claim.assigneeName
        ? `Reassigned from ${claim.assigneeName} to ${target.name}. Reason: ${why}`
        : `Assigned to ${target.name}. Reason: ${why}`;
      this.db
        .prepare("INSERT INTO history (claim_id, actor_id, from_status, to_status, reason, at, kind) VALUES (?, ?, ?, ?, ?, ?, 'reassign')")
        .run(claimId, actor.id, claim.status, claim.status, note, ts);
      return { ok: true as const, claim: this.getClaim(claimId)! };
    });
  }

  setAiHint(claimId: string, hint: AiHint): void {
    this.db.prepare("UPDATE claims SET ai_hint_json = ? WHERE id = ?").run(JSON.stringify(hint), claimId);
  }

  setPoliceReportFiled(claimId: string, filed: boolean): void {
    this.db.prepare("UPDATE claims SET police_report_filed = ? WHERE id = ?").run(filed ? 1 : 0, claimId);
  }

  /** Raw history insert, used only by the seed to backdate events. */
  insertHistoryRaw(claimId: string, actorId: string, from: Status | null, to: Status, reason: string | null, at: string): void {
    this.db.prepare("INSERT INTO history (claim_id, actor_id, from_status, to_status, reason, at) VALUES (?, ?, ?, ?, ?, ?)").run(claimId, actorId, from, to, reason, at);
  }
  setClaimStateRaw(claimId: string, status: Status, assigneeId: string | null, updatedAt: string): void {
    this.db.prepare("UPDATE claims SET status = ?, assignee_id = ?, updated_at = ? WHERE id = ?").run(status, assigneeId, updatedAt, claimId);
  }

  isEmpty(): boolean {
    return Number((this.db.prepare("SELECT COUNT(*) AS n FROM users").get() as Row).n) === 0;
  }
}

// One store per server process. globalThis survives Next.js dev hot reloads.
const g = globalThis as unknown as { __tenangStore?: Store };

export function getStore(): Store {
  if (!g.__tenangStore) {
    // ASSUMED (A-05): default DB path. v2 because the manager role changed the users CHECK constraint
    // and added history.kind; older files keep the old schema (no migration, the demo seeds fresh).
    const s = new Store(process.env.TENANG_DB_PATH || "./data/tenang-v2.db");
    if (s.isEmpty()) seed(s, new Date());
    g.__tenangStore = s;
  }
  return g.__tenangStore;
}
