/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending)
 */
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { TERMINAL, checkTransition, type Actor, type Status } from "../core/status";
import { scanKeywords, raiseFlags } from "../core/keywords";
import { offsetClock, type Clock } from "../core/clock";
import { DEFAULT_NEEDS, type AddOn, type AiHint, type Claim, type HistoryRow, type IncidentKind, type Line, type Needs, type PlanId, type Policy, type UrgentReason, type User } from "../core/types";
import { seed, seedPolicies } from "./seed";
import { chainHash, GENESIS, LEGACY } from "../core/chain";
import { hashPassword } from "../auth/password";
import { PHOTO_LIMITS, type PhotoMeta, type PhotoMime, type PhotoNote } from "../core/photos";
import type { Notification, NotificationSource } from "../core/notifications";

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
  line TEXT NOT NULL DEFAULT 'vehicle', address TEXT NOT NULL DEFAULT '',
  police_report_filed INTEGER NOT NULL DEFAULT 0, estimated_sen INTEGER, keyword_hits_json TEXT NOT NULL DEFAULT '[]',
  duplicate_of TEXT, ai_hint_json TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT, claim_id TEXT NOT NULL REFERENCES claims(id), actor_id TEXT NOT NULL,
  from_status TEXT, to_status TEXT NOT NULL, reason TEXT, at TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'status' CHECK (kind IN ('status','reassign','note'))
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY, holder_id TEXT NOT NULL REFERENCES users(id), policy_no TEXT NOT NULL,
  line TEXT NOT NULL CHECK (line IN ('vehicle','property')), plan TEXT NOT NULL,
  plate TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
  sum_insured_sen INTEGER NOT NULL, excess_sen INTEGER NOT NULL, add_ons_json TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT, claim_id TEXT NOT NULL REFERENCES claims(id), mime TEXT NOT NULL,
  bytes INTEGER NOT NULL, data BLOB NOT NULL, uploaded_by TEXT NOT NULL, at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, user_id TEXT,
  event TEXT NOT NULL CHECK (event IN ('login_ok','login_failed')), at TEXT NOT NULL,
  prev_hash TEXT, row_hash TEXT
);
CREATE TABLE IF NOT EXISTS audit_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, actor_id TEXT NOT NULL, event TEXT NOT NULL, detail TEXT NOT NULL, at TEXT NOT NULL
);
`;

type Row = Record<string, unknown>;

type HistoryKind = "status" | "reassign" | "note";

/** Fields a history row's hash covers. A reassign or note row also covers its kind, so it cannot be relabelled. */
function historyFields(
  claimId: string, actorId: string, from: string | null, to: string, reason: string | null, at: string, kind: HistoryKind,
): (string | null)[] {
  const base = [claimId, actorId, from, to, reason, at];
  return kind === "status" ? base : [...base, kind];
}

export class Store {
  readonly db: DatabaseSync;

  constructor(path: string) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec("PRAGMA foreign_keys = ON;");
    this.db.exec(SCHEMA);
    // Existing databases from before D-23/D-24 get the new columns. Rows written before then keep NULL hashes.
    this.ensureColumn("users", "password_hash", "TEXT");
    this.ensureColumn("history", "prev_hash", "TEXT");
    this.ensureColumn("history", "row_hash", "TEXT");
    // Property cover (D-30): databases from before it get the line and address columns. Old rows are car claims.
    this.ensureColumn("claims", "line", "TEXT NOT NULL DEFAULT 'vehicle'");
    this.ensureColumn("claims", "address", "TEXT NOT NULL DEFAULT ''");
    // D-31: claimant "super urgent" flag.
    this.ensureColumn("claims", "claimant_urgent", "INTEGER NOT NULL DEFAULT 0");
    this.ensureColumn("claims", "urgent_reason", "TEXT");
    this.ensureColumn("claims", "urgent_note", "TEXT");
    this.ensureColumn("claims", "urgent_at", "TEXT");
    // D-34: AI photo notes (JSON of a PhotoNote; NULL until the model has answered).
    this.ensureColumn("photos", "ai_note_json", "TEXT");
    // D-38: every claim is filed under one of the claimant's policies. Old rows keep NULL until backfillPolicyLinks().
    this.ensureColumn("claims", "policy_id", "TEXT REFERENCES policies(id)");
    // D-39: dummy policies keep the covers chosen and the dummy monthly payment.
    this.ensureColumn("policies", "cover_ids_json", "TEXT NOT NULL DEFAULT '[]'");
    this.ensureColumn("policies", "monthly_sen", "INTEGER NOT NULL DEFAULT 0");
    // D-40 (S-01, S-03): when a policy was bought (NULL for seeded ones = no restriction), and the per-user sign-out counter.
    this.ensureColumn("policies", "purchased_at", "TEXT");
    this.ensureColumn("users", "session_epoch", "INTEGER NOT NULL DEFAULT 0");
    this.allowNoteHistory();
    this.initNotifications(); // D-33
  }

  /** D-40 (S-11): a history database made before "note" rows has a CHECK that refuses them. Rebuild the table once, keeping every row and id. */
  private allowNoteHistory(): void {
    const r = this.db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'history'").get() as Row | undefined;
    if (!r || String(r.sql).includes("'note'")) return;
    this.tx(() => {
      this.db.exec(`CREATE TABLE history_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT, claim_id TEXT NOT NULL REFERENCES claims(id), actor_id TEXT NOT NULL,
        from_status TEXT, to_status TEXT NOT NULL, reason TEXT, at TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'status' CHECK (kind IN ('status','reassign','note')), prev_hash TEXT, row_hash TEXT
      );
      INSERT INTO history_new (id, claim_id, actor_id, from_status, to_status, reason, at, kind, prev_hash, row_hash)
        SELECT id, claim_id, actor_id, from_status, to_status, reason, at, kind, prev_hash, row_hash FROM history;
      DROP TABLE history;
      ALTER TABLE history_new RENAME TO history`);
    });
  }

  private ensureColumn(table: string, column: string, type: string): void {
    const cols = this.db.prepare(`PRAGMA table_info(${table})`).all() as Row[];
    if (!cols.some((c) => c.name === column)) this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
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
  /** Stored password hash for a user, or null. Only the sign-in route reads it. */
  getPasswordHash(userId: string): string | null {
    const r = this.db.prepare("SELECT password_hash FROM users WHERE id = ?").get(userId) as Row | undefined;
    return r?.password_hash ? String(r.password_hash) : null;
  }

  /** Give every user without a password the demo password (D-23). Existing users keep theirs. */
  ensurePasswords(password: string): void {
    const rows = this.db.prepare("SELECT id FROM users WHERE password_hash IS NULL").all() as Row[];
    for (const r of rows) {
      this.db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), String(r.id));
    }
  }

  /** The user's sign-out counter, or null for an unknown user (S-03). A cookie is valid only while its epoch equals this. */
  getSessionEpoch(userId: string): number | null {
    const r = this.db.prepare("SELECT session_epoch FROM users WHERE id = ?").get(userId) as Row | undefined;
    return r ? Number(r.session_epoch) : null;
  }
  /** Sign out everywhere: every cookie signed with the old number stops working. */
  bumpSessionEpoch(userId: string): void {
    this.db.prepare("UPDATE users SET session_epoch = session_epoch + 1 WHERE id = ?").run(userId);
  }

  setNeeds(userId: string, needs: Needs): void {
    this.db.prepare("UPDATE users SET needs_json = ? WHERE id = ?").run(JSON.stringify(needs), userId);
  }

  // ------------------------------------------------------------ hash chain (D-24)

  /** HMAC key: HISTORY_HMAC_KEY if set, else a random key generated once and kept in settings. */
  private hmacKey(): string {
    if (process.env.HISTORY_HMAC_KEY) return process.env.HISTORY_HMAC_KEY;
    const r = this.db.prepare("SELECT value FROM settings WHERE key = 'history_hmac_key'").get() as Row | undefined;
    if (r) return String(r.value);
    const k = randomBytes(32).toString("hex");
    this.db.prepare("INSERT INTO settings (key, value) VALUES ('history_hmac_key', ?)").run(k);
    return k;
  }

  private lastHistoryHash(claimId: string): string {
    const last = this.db.prepare("SELECT row_hash FROM history WHERE claim_id = ? AND row_hash IS NOT NULL ORDER BY id DESC LIMIT 1").get(claimId) as Row | undefined;
    if (last) return String(last.row_hash);
    const any = this.db.prepare("SELECT 1 AS n FROM history WHERE claim_id = ? LIMIT 1").get(claimId);
    return any ? LEGACY : GENESIS;
  }

  /** Every history write goes through here, so every row is chained. */
  private appendHistory(
    claimId: string, actorId: string, from: Status | null, to: Status, reason: string | null, at: string,
    kind: HistoryKind = "status",
  ): void {
    const prev = this.lastHistoryHash(claimId);
    const hash = chainHash(this.hmacKey(), historyFields(claimId, actorId, from, to, reason, at, kind), prev);
    this.db.prepare(
      "INSERT INTO history (claim_id, actor_id, from_status, to_status, reason, at, prev_hash, row_hash, kind) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(claimId, actorId, from, to, reason, at, prev, hash, kind);
  }

  /** Recompute one claim's chain. Rows with no hash are counted as legacy and not failures. */
  verifyChain(claimId: string): { ok: boolean; checked: number; legacy: number; brokenAtId: number | null } {
    const rows = this.db.prepare("SELECT * FROM history WHERE claim_id = ? ORDER BY id").all(claimId) as Row[];
    const key = this.hmacKey();
    let legacy = 0;
    let checked = 0;
    let prev: string | null = null;
    for (const r of rows) {
      if (r.row_hash == null) { legacy++; continue; }
      const expectedPrev = prev ?? (legacy > 0 ? LEGACY : GENESIS);
      const fields = historyFields(
        String(r.claim_id), String(r.actor_id), (r.from_status as string) ?? null, String(r.to_status),
        (r.reason as string) ?? null, String(r.at), r.kind === "reassign" ? "reassign" : r.kind === "note" ? "note" : "status",
      );
      const recomputed = chainHash(key, fields, String(r.prev_hash));
      if (String(r.prev_hash) !== expectedPrev || recomputed !== String(r.row_hash)) {
        return { ok: false, checked, legacy, brokenAtId: Number(r.id) };
      }
      prev = String(r.row_hash);
      checked++;
    }
    return { ok: true, checked, legacy, brokenAtId: null };
  }

  /** Login attempts: one chain over the whole table. Never stores a password. */
  recordAuthEvent(username: string, userId: string | null, event: "login_ok" | "login_failed"): void {
    const last = this.db.prepare("SELECT row_hash FROM auth_events WHERE row_hash IS NOT NULL ORDER BY id DESC LIMIT 1").get() as Row | undefined;
    const prev = last ? String(last.row_hash) : GENESIS;
    const at = this.clock().now().toISOString();
    const hash = chainHash(this.hmacKey(), [username, userId, event, at], prev);
    this.db.prepare("INSERT INTO auth_events (username, user_id, event, at, prev_hash, row_hash) VALUES (?, ?, ?, ?, ?, ?)")
      .run(username, userId, event, at, prev, hash);
  }

  verifyAuthChain(): { ok: boolean; checked: number; brokenAtId: number | null } {
    const rows = this.db.prepare("SELECT * FROM auth_events ORDER BY id").all() as Row[];
    const key = this.hmacKey();
    let prev = GENESIS;
    let checked = 0;
    for (const r of rows) {
      const fields = [String(r.username), (r.user_id as string) ?? null, String(r.event), String(r.at)];
      if (String(r.prev_hash) !== prev || chainHash(key, fields, prev) !== String(r.row_hash)) {
        return { ok: false, checked, brokenAtId: Number(r.id) };
      }
      prev = String(r.row_hash);
      checked++;
    }
    return { ok: true, checked, brokenAtId: null };
  }

  // ------------------------------------------------------------ policies (D-38)

  private toPolicy(r: Row): Policy {
    return {
      id: String(r.id), holderId: String(r.holder_id), policyNo: String(r.policy_no), line: r.line === "property" ? "property" : "vehicle",
      plan: r.plan as PlanId, plate: String(r.plate ?? ""), address: String(r.address ?? ""), startsAt: String(r.starts_at), endsAt: String(r.ends_at),
      sumInsuredSen: Number(r.sum_insured_sen), excessSen: Number(r.excess_sen), addOns: JSON.parse(String(r.add_ons_json || "[]")) as AddOn[],
      coverIds: JSON.parse(String(r.cover_ids_json || "[]")) as string[], monthlySen: Number(r.monthly_sen ?? 0),
      purchasedAt: (r.purchased_at as string) ?? null,
    };
  }
  insertPolicy(p: Policy): void {
    this.db
      .prepare(
        `INSERT INTO policies (id, holder_id, policy_no, line, plan, plate, address, starts_at, ends_at, sum_insured_sen, excess_sen, add_ons_json, cover_ids_json, monthly_sen, purchased_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(p.id, p.holderId, p.policyNo, p.line, p.plan, p.plate, p.address, p.startsAt, p.endsAt, p.sumInsuredSen, p.excessSen, JSON.stringify(p.addOns), JSON.stringify(p.coverIds ?? []), p.monthlySen ?? 0, p.purchasedAt ?? null);
  }
  getPolicy(id: string): Policy | null {
    const r = this.db.prepare("SELECT * FROM policies WHERE id = ?").get(id) as Row | undefined;
    return r ? this.toPolicy(r) : null;
  }
  /** One person's policies, newest period first. Scoped to the holder: nobody lists another person's. */
  listPolicies(holderId: string): Policy[] {
    return (this.db.prepare("SELECT * FROM policies WHERE holder_id = ? ORDER BY ends_at DESC, id").all(holderId) as Row[]).map((r) => this.toPolicy(r));
  }
  policyCount(): number {
    return Number((this.db.prepare("SELECT COUNT(*) AS n FROM policies").get() as Row).n);
  }
  /** How many policies one person holds (the per-person cap, S-08). */
  countPolicies(holderId: string): number {
    return Number((this.db.prepare("SELECT COUNT(*) AS n FROM policies WHERE holder_id = ?").get(holderId) as Row).n);
  }
  /**
   * True when this plate (car) or address (home) is on a policy held by someone else that has not ended yet (S-02).
   * Plates ignore case and spaces; addresses ignore case and outer spaces. `today` is the Malaysia day, "YYYY-MM-DD".
   */
  insuredTakenByOther(line: Line, key: string, holderId: string, today: string): boolean {
    const match = line === "property"
      ? "line = 'property' AND lower(trim(address)) = lower(trim(?))"
      : "line = 'vehicle' AND upper(replace(plate,' ','')) = upper(replace(?,' ',''))";
    const r = this.db.prepare(`SELECT 1 AS n FROM policies WHERE ${match} AND holder_id <> ? AND ends_at >= ? LIMIT 1`).get(key, holderId, today);
    return !!r;
  }

  /**
   * Link claims made before policies existed: same claimant and same plate (car) or address (home), newest period first.
   * Only touches claims with no policy yet, so it is safe to run on every start. Claims with no match stay unlinked.
   */
  backfillPolicyLinks(): number {
    const open = this.db.prepare("SELECT id, claimant_id, line, plate, address FROM claims WHERE policy_id IS NULL").all() as Row[];
    const find = this.db.prepare(
      `SELECT id FROM policies WHERE holder_id = ? AND line = ? AND
         (CASE WHEN line = 'property' THEN lower(trim(address)) = lower(trim(?)) ELSE upper(replace(plate,' ','')) = upper(replace(?,' ','')) END)
       ORDER BY ends_at DESC LIMIT 1`,
    );
    const link = this.db.prepare("UPDATE claims SET policy_id = ? WHERE id = ? AND policy_id IS NULL");
    return this.tx(() => {
      let n = 0;
      for (const c of open) {
        const key = c.line === "property" ? String(c.address ?? "") : String(c.plate ?? "");
        if (!key.trim()) continue;
        const hit = find.get(String(c.claimant_id), String(c.line), key, key) as Row | undefined;
        if (hit) { link.run(String(hit.id), String(c.id)); n++; }
      }
      return n;
    });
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
      line: (r.line === "property" ? "property" : "vehicle") as Line,
      policyId: (r.policy_id as string) ?? null,
      plate: String(r.plate),
      address: String(r.address ?? ""),
      injured: !!r.injured,
      drivable: !!r.drivable,
      policeReportFiled: !!r.police_report_filed,
      estimatedSen: r.estimated_sen == null ? null : Number(r.estimated_sen),
      keywordHits: JSON.parse(String(r.keyword_hits_json || "[]")),
      duplicateOf: (r.duplicate_of as string) ?? null,
      aiHint: r.ai_hint_json ? (JSON.parse(String(r.ai_hint_json)) as AiHint) : null,
      claimantUrgent: !!r.claimant_urgent,
      urgentReason: (r.urgent_reason as UrgentReason) ?? null,
      urgentNote: (r.urgent_note as string) ?? null,
      urgentAt: (r.urgent_at as string) ?? null,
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
  /** Claims of one person that are not approved or rejected yet (the per-person cap, S-08). */
  countOpenClaims(claimantId: string): number {
    const marks = TERMINAL.map(() => "?").join(",");
    return Number((this.db.prepare(`SELECT COUNT(*) AS n FROM claims WHERE claimant_id = ? AND status NOT IN (${marks})`).get(claimantId, ...TERMINAL) as Row).n);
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

  /**
   * Same plate (car claims) or same address (home claims) + same incident date (Malaysia time) as an earlier
   * claim under the same line → possible duplicate (practice-repo idea, extended for property in D-30).
   */
  findDuplicate(line: Line, key: string, incidentAt: string, excludeId?: string): string | null {
    const day = (iso: string) => new Date(new Date(iso).getTime() + 8 * 3600_000).toISOString().slice(0, 10);
    const match = line === "property"
      ? "line = 'property' AND lower(trim(address)) = lower(trim(?))"
      : "line = 'vehicle' AND upper(replace(plate,' ','')) = upper(replace(?,' ',''))";
    const rows = this.db.prepare(`SELECT id, incident_at FROM claims WHERE ${match} ORDER BY created_at`).all(key) as Row[];
    const hit = rows.find((r) => r.id !== excludeId && day(String(r.incident_at)) === day(incidentAt));
    return hit ? String(hit.id) : null;
  }

  createClaim(
    input: {
      what: IncidentKind; incidentAt: string; location: string; description: string;
      /** Car claims give a plate; home claims give an address. Defaults to a car claim. */
      line?: Line; plate?: string; address?: string;
      /** D-38: the policy the claim is filed under. It decides the line and fixes the plate or address (the input values are ignored). */
      policyId?: string | null;
      injured: boolean; drivable: boolean; policeReportFiled: boolean; estimatedSen: number | null;
      urgent?: { reason: UrgentReason; note: string | null } | null;
    },
    claimant: User,
    now: Date,
    id?: string,
  ): Claim {
    const kw = scanKeywords(input.description);
    const policy = input.policyId ? this.getPolicy(input.policyId) : null;
    if (input.policyId && (!policy || policy.holderId !== claimant.id)) throw new Error("createClaim: the policy is missing or belongs to someone else");
    const line: Line = policy?.line ?? input.line ?? "vehicle";
    const plate = policy ? policy.plate : line === "vehicle" ? (input.plate ?? "").trim() : "";
    const address = policy ? policy.address : line === "property" ? (input.address ?? "").trim() : "";
    const flags = raiseFlags({ injured: input.injured, drivable: input.drivable }, kw);
    // A home claim has no drivable question: it is stored as drivable and the car-only keyword does not apply.
    const drivable = line === "vehicle" ? flags.drivable : true;
    return this.tx(() => {
      const claimId = id ?? this.nextClaimId();
      const dup = this.findDuplicate(line, line === "property" ? address : plate, input.incidentAt);
      const ts = now.toISOString();
      this.db
        .prepare(
          `INSERT INTO claims (id, claimant_id, assignee_id, status, what, incident_at, location, description, plate,
           injured, drivable, police_report_filed, estimated_sen, keyword_hits_json, duplicate_of, created_at, updated_at, line, address, policy_id)
           VALUES (?, ?, NULL, 'submitted', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(claimId, claimant.id, input.what, input.incidentAt, input.location, input.description, plate,
          flags.injured ? 1 : 0, drivable ? 1 : 0, input.policeReportFiled ? 1 : 0, input.estimatedSen,
          JSON.stringify(kw.matched), dup, ts, ts, line, address, policy?.id ?? null);
      this.appendHistory(claimId, claimant.id, null, "submitted", "Claim reported", ts);
      if (input.urgent) this.writeUrgent(claimId, input.urgent.reason, input.urgent.note, ts);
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
      // D-40 (S-10): taking a submitted claim on keeps a manager's pre-assignment; only an unassigned claim goes to the officer.
      const assignee = claim.status === "submitted" && to === "in_review" ? (claim.assigneeId ?? actor.id) : claim.assigneeId;
      this.db.prepare("UPDATE claims SET status = ?, assignee_id = ?, updated_at = ? WHERE id = ?").run(to, assignee, ts, claimId);
      this.appendHistory(claimId, actor.id, claim.status, to, reason?.trim() || null, ts);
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
      this.appendHistory(claimId, actor.id, claim.status, claim.status, note, ts, "reassign");
      return { ok: true as const, claim: this.getClaim(claimId)! };
    });
  }

  setAiHint(claimId: string, hint: AiHint): void {
    this.db.prepare("UPDATE claims SET ai_hint_json = ? WHERE id = ?").run(JSON.stringify(hint), claimId);
  }

  setPoliceReportFiled(claimId: string, filed: boolean): void {
    this.db.prepare("UPDATE claims SET police_report_filed = ? WHERE id = ?").run(filed ? 1 : 0, claimId);
  }

  /**
   * The owner changes the "police report filed" flag on an open claim (S-11). A closed claim is refused (409).
   * A real change also writes a staff-only "note" history row, in the same transaction; setting the same value writes nothing.
   */
  changePoliceReport(claimId: string, filed: boolean, actor: Actor):
    | { ok: true; claim: Claim }
    | { ok: false; code: 403 | 404 | 409; message: string } {
    return this.tx(() => {
      const claim = this.getClaim(claimId);
      if (!claim) return { ok: false as const, code: 404 as const, message: "Claim not found." };
      if (actor.role !== "claimant" || claim.claimantId !== actor.id) return { ok: false as const, code: 403 as const, message: "This is not your claim." };
      if (TERMINAL.includes(claim.status)) return { ok: false as const, code: 409 as const, message: "This claim is closed, so the police report answer can no longer be changed." };
      if (claim.policeReportFiled !== filed) {
        this.setPoliceReportFiled(claimId, filed);
        this.appendHistory(claimId, actor.id, claim.status, claim.status, `Claimant changed the police report answer to ${filed ? "filed" : "not filed"}.`, this.clock().now().toISOString(), "note");
      }
      return { ok: true as const, claim: this.getClaim(claimId)! };
    });
  }

  /** Who did what, when: demo controls that change shared state (S-09). */
  recordAudit(actorId: string, event: string, detail: string): void {
    this.db.prepare("INSERT INTO audit_events (actor_id, event, detail, at) VALUES (?, ?, ?, ?)").run(actorId, event, detail, this.clock().now().toISOString());
  }
  listAudit(limit = 50): { id: number; actorId: string; event: string; detail: string; at: string }[] {
    const rows = this.db.prepare("SELECT * FROM audit_events ORDER BY id DESC LIMIT ?").all(Math.max(1, Math.min(500, Math.trunc(limit) || 50))) as Row[];
    return rows.map((r) => ({ id: Number(r.id), actorId: String(r.actor_id), event: String(r.event), detail: String(r.detail), at: String(r.at) }));
  }

  /** Raw history insert, used only by the seed to backdate events. */
  insertHistoryRaw(claimId: string, actorId: string, from: Status | null, to: Status, reason: string | null, at: string): void {
    this.appendHistory(claimId, actorId, from, to, reason, at);
  }
  setClaimStateRaw(claimId: string, status: Status, assigneeId: string | null, updatedAt: string): void {
    this.db.prepare("UPDATE claims SET status = ?, assignee_id = ?, updated_at = ? WHERE id = ?").run(status, assigneeId, updatedAt, claimId);
  }

  // ------------------------------------------------------------ super urgent (D-31)

  private writeUrgent(claimId: string, reason: UrgentReason, note: string | null, at: string): void {
    // "Someone is hurt" raises the injured flag, like the keyword safety net: raise-only, never lowers.
    this.db
      .prepare(
        `UPDATE claims SET claimant_urgent = 1, urgent_reason = ?, urgent_note = ?, urgent_at = ?,
         injured = CASE WHEN ? = 'someone_hurt' THEN 1 ELSE injured END WHERE id = ?`,
      )
      .run(reason, note, at, reason, claimId);
  }

  /** The claim's owner marks an open claim super urgent. */
  markUrgent(claimId: string, reason: UrgentReason, note: string | null, actor: Actor):
    | { ok: true; claim: Claim }
    | { ok: false; code: 403 | 404 | 409; message: string } {
    return this.tx(() => {
      const claim = this.getClaim(claimId);
      if (!claim) return { ok: false as const, code: 404 as const, message: "Claim not found." };
      if (actor.role !== "claimant" || claim.claimantId !== actor.id) return { ok: false as const, code: 403 as const, message: "Only the person who made the claim can mark it urgent." };
      if (TERMINAL.includes(claim.status)) return { ok: false as const, code: 409 as const, message: "This claim is closed." };
      this.writeUrgent(claimId, reason, note, this.clock().now().toISOString());
      return { ok: true as const, claim: this.getClaim(claimId)! };
    });
  }

  // ------------------------------------------------------------ photos (D-37)

  /** Store one photo. The caller has already checked owner, type (magic bytes) and size. */
  addPhoto(claimId: string, mime: PhotoMime, data: Uint8Array, uploadedBy: string): PhotoMeta | { error: string } {
    return this.tx(() => {
      const n = (this.db.prepare("SELECT COUNT(*) AS n FROM photos WHERE claim_id = ?").get(claimId) as Row).n as number;
      if (n >= PHOTO_LIMITS.maxPerClaim) return { error: `A claim can have at most ${PHOTO_LIMITS.maxPerClaim} photos.` };
      const at = this.clock().now().toISOString();
      const r = this.db
        .prepare("INSERT INTO photos (claim_id, mime, bytes, data, uploaded_by, at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(claimId, mime, data.byteLength, data, uploadedBy, at);
      return { id: Number(r.lastInsertRowid), claimId, mime, bytes: data.byteLength, uploadedBy, at };
    });
  }

  listPhotos(claimId: string): PhotoMeta[] {
    const rows = this.db.prepare("SELECT id, claim_id, mime, bytes, uploaded_by, at FROM photos WHERE claim_id = ? ORDER BY id").all(claimId) as Row[];
    return rows.map((r) => ({
      id: Number(r.id), claimId: String(r.claim_id), mime: r.mime as PhotoMime, bytes: Number(r.bytes),
      uploadedBy: String(r.uploaded_by), at: String(r.at),
    }));
  }

  getPhoto(claimId: string, photoId: number): { mime: PhotoMime; data: Uint8Array } | null {
    const r = this.db.prepare("SELECT mime, data FROM photos WHERE claim_id = ? AND id = ?").get(claimId, photoId) as Row | undefined;
    return r ? { mime: r.mime as PhotoMime, data: r.data as Uint8Array } : null;
  }

  // ------------------------------------------------------------ notifications (D-33)
  // In-app status updates for the claimant (table app_notifications). Every read and write is scoped to user_id, so nobody sees or clears another person's.

  private initNotifications(): void {
    // An earlier build named this table "notifications"; that name now belongs to the email outbox (D-29). Move it aside once.
    const cols = this.db.prepare("PRAGMA table_info(notifications)").all() as Row[];
    if (cols.some((c) => c.name === "user_id")) {
      this.db.exec("DROP INDEX IF EXISTS notifications_user; ALTER TABLE notifications RENAME TO app_notifications");
    }
    this.db.exec(`CREATE TABLE IF NOT EXISTS app_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL REFERENCES users(id), claim_id TEXT NOT NULL REFERENCES claims(id),
      kind TEXT NOT NULL DEFAULT 'status' CHECK (kind IN ('status')), title TEXT NOT NULL, body TEXT NOT NULL, quote TEXT,
      source TEXT NOT NULL CHECK (source IN ('openrouter','anthropic','template')), created_at TEXT NOT NULL, read_at TEXT
    );
    CREATE INDEX IF NOT EXISTS app_notifications_user ON app_notifications (user_id, id)`);
  }

  private toNotification(r: Row): Notification {
    return {
      id: Number(r.id), userId: String(r.user_id), claimId: String(r.claim_id), kind: "status", title: String(r.title), body: String(r.body),
      quote: (r.quote as string) ?? null, source: r.source as NotificationSource, createdAt: String(r.created_at), readAt: (r.read_at as string) ?? null,
    };
  }

  /** Add a notification for the claim's own claimant. Returns null if the claim is missing or belongs to someone else. */
  addNotification(n: { userId: string; claimId: string; title: string; body: string; quote?: string | null; source: NotificationSource }): Notification | null {
    const claim = this.getClaim(n.claimId);
    if (!claim || claim.claimantId !== n.userId) return null;
    const at = this.clock().now().toISOString();
    const r = this.db
      .prepare("INSERT INTO app_notifications (user_id, claim_id, kind, title, body, quote, source, created_at) VALUES (?, ?, 'status', ?, ?, ?, ?, ?)")
      .run(n.userId, n.claimId, n.title, n.body, n.quote ?? null, n.source, at);
    return { id: Number(r.lastInsertRowid), userId: n.userId, claimId: n.claimId, kind: "status", title: n.title, body: n.body, quote: n.quote ?? null, source: n.source, createdAt: at, readAt: null };
  }

  /** This user's newest notifications first. */
  listNotifications(userId: string, limit = 20): Notification[] {
    const cap = Math.max(1, Math.min(100, Math.trunc(limit) || 20));
    return (this.db.prepare("SELECT * FROM app_notifications WHERE user_id = ? ORDER BY id DESC LIMIT ?").all(userId, cap) as Row[]).map((r) => this.toNotification(r));
  }

  unreadCount(userId: string): number {
    return Number((this.db.prepare("SELECT COUNT(*) AS n FROM app_notifications WHERE user_id = ? AND read_at IS NULL").get(userId) as Row).n);
  }

  /** Mark some (or all) of this user's notifications read. Ids that belong to someone else are ignored. Returns how many changed. */
  markRead(userId: string, which: number[] | "all"): number {
    const at = this.clock().now().toISOString();
    if (which === "all") {
      return Number(this.db.prepare("UPDATE app_notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL").run(at, userId).changes);
    }
    return this.tx(() => {
      const stmt = this.db.prepare("UPDATE app_notifications SET read_at = ? WHERE user_id = ? AND id = ? AND read_at IS NULL");
      return which.reduce((sum, id) => sum + Number(stmt.run(at, userId, id).changes), 0);
    });
  }

  /** Save the AI note for one photo (D-34). Returns false if the photo is not on that claim. */
  setPhotoNote(claimId: string, photoId: number, note: PhotoNote): boolean {
    const r = this.db.prepare("UPDATE photos SET ai_note_json = ? WHERE claim_id = ? AND id = ?").run(JSON.stringify(note), claimId, photoId);
    return Number(r.changes) > 0;
  }

  /** AI notes by photo id. A photo with no note yet maps to null (still pending). */
  getPhotoNotes(claimId: string): Record<number, PhotoNote | null> {
    const rows = this.db.prepare("SELECT id, ai_note_json FROM photos WHERE claim_id = ? ORDER BY id").all(claimId) as Row[];
    const out: Record<number, PhotoNote | null> = {};
    for (const r of rows) {
      let note: PhotoNote | null = null;
      if (typeof r.ai_note_json === "string") {
        try { note = JSON.parse(r.ai_note_json) as PhotoNote; } catch { note = null; }
      }
      out[Number(r.id)] = note;
    }
    return out;
  }

  isEmpty(): boolean {
    return Number((this.db.prepare("SELECT COUNT(*) AS n FROM users").get() as Row).n) === 0;
  }
}

// One store per server process. globalThis survives Next.js dev hot reloads.
const g = globalThis as unknown as { __tenangStore?: Store };

export function getStore(): Store {
  // A hot reload can leave an old Store from before a code change (e.g. missing a new method).
  // If the kept object is not an instance of the current class, open a fresh one.
  if (g.__tenangStore && !(g.__tenangStore instanceof Store)) g.__tenangStore = undefined;
  if (!g.__tenangStore) {
    // ASSUMED (A-05): default DB path. v3 since user ids became plain names (ahmad, aina…); v2 because the manager role changed the users CHECK constraint
    // and added history.kind; older files keep the old schema (no migration, the demo seeds fresh).
    const s = new Store(process.env.TENANG_DB_PATH || "./data/tenang-v3.db");
    if (s.isEmpty()) seed(s, new Date());
    // D-38: a database from before policies gets the demo policies once, then its old claims are linked by claimant + plate/address.
    else if (s.policyCount() === 0) seedPolicies(s, new Date());
    s.backfillPolicyLinks();
    // D-23: demo password for accounts that have none yet (set DEMO_PASSWORD to change it).
    s.ensurePasswords(process.env.DEMO_PASSWORD || "demo1234");
    g.__tenangStore = s;
  }
  return g.__tenangStore;
}
