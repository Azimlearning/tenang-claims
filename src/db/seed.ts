/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending: all names, plates and places are fictional)
 */
import type { Store } from "./store";
import type { IncidentKind, Line, Policy, User } from "../core/types";
import type { Status } from "../core/status";
import { HOUR_MS } from "../core/clock";
import { malaysiaDay } from "../core/policy";

// 14 fictional claims (12 car, 2 home) across all statuses, 2 claimants, 2 officers, 1 manager (docs/BRIEF.md §5).
// History is created through changeStatus(), so even seed data obeys the transition table.

export const SEED_USERS: User[] = [
  { id: "ahmad", name: "Pakcik Ahmad", role: "claimant", needs: { bigText: true, oneStep: true, pictures: true, hurry: false } },
  { id: "aina", name: "Aina", role: "claimant", needs: { bigText: false, oneStep: false, pictures: false, hurry: true } },
  { id: "meiling", name: "Officer Mei Ling", role: "officer", needs: { bigText: false, oneStep: false, pictures: false, hurry: false } },
  // ASSUMED: the brief asks for 2 officers but names one; this second name is fictional and chosen at scaffold time.
  { id: "daniel", name: "Officer Daniel", role: "officer", needs: { bigText: false, oneStep: false, pictures: false, hurry: false } },
  // ASSUMED: a fictional manager for the team view (D-26). Reads every claim and reassigns; never decides one.
  { id: "farah", name: "Manager Farah", role: "manager", needs: { bigText: false, oneStep: false, pictures: false, hurry: false } },
];

interface Spec {
  claimant: "ahmad" | "aina";
  what: IncidentKind;
  incidentHoursAgo: number;
  location: string;
  description: string;
  /** Car claims only. Empty for home claims. */
  plate: string;
  /** Home claims only (D-30). */
  line?: Line;
  address?: string;
  injured?: boolean;
  drivable?: boolean;
  police?: boolean;
  estimateSen?: number | null;
  /** Hours after the report when each move happened. */
  moves?: Array<{ to: Status; by: string; reason?: string; afterHours: number }>;
}

const SPECS: Spec[] = [
  {
    claimant: "aina", what: "collision", incidentHoursAgo: 20, location: "Jalan SS2/24, Petaling Jaya",
    description: "Rear-ended at a traffic light. My passenger hurt her neck and went to hospital. Car has to be towed.",
    plate: "WXA 1001", injured: true, drivable: false, police: false, estimateSen: 850000,
  },
  {
    claimant: "ahmad", what: "hit_while_parked", incidentHoursAgo: 30, location: "Car park, Seksyen 13, Shah Alam",
    description: "Someone hit my parked car and drove off. Front bumper is cracked. I can still drive it.",
    plate: "BKD 2002", police: true, estimateSen: 145000,
  },
  {
    claimant: "aina", what: "hit_while_parked", incidentHoursAgo: 52, location: "Mall basement car park, Petaling Jaya",
    description: "Door dented while parked. Other driver left a note with their phone number.",
    plate: "WXA 1001", police: true, estimateSen: 90000,
    moves: [{ to: "in_review", by: "daniel", afterHours: 2 }],
  },
  {
    claimant: "ahmad", what: "collision", incidentHoursAgo: 75, location: "Persiaran Kayangan, Shah Alam",
    description: "Low-speed collision at a junction. Side mirror and left door damaged.",
    plate: "BKD 2002", police: true, estimateSen: 220000,
    moves: [
      { to: "in_review", by: "meiling", afterHours: 3 },
      { to: "info_requested", by: "meiling", reason: "Please upload a photo of the other car's number plate.", afterHours: 5 },
    ],
  },
  {
    claimant: "aina", what: "theft", incidentHoursAgo: 100, location: "Apartment car park, Kelana Jaya",
    description: "Window smashed and dashcam stolen overnight.",
    plate: "WXC 3003", police: true, estimateSen: 120000,
    moves: [{ to: "in_review", by: "meiling", afterHours: 1 }],
  },
  {
    claimant: "aina", what: "collision", incidentHoursAgo: 130, location: "Federal Highway, near Subang",
    description: "Car in front braked suddenly. Bonnet and radiator damaged, car was towed to a workshop.",
    plate: "WXD 4004", drivable: false, police: true, estimateSen: 640000,
    moves: [
      { to: "in_review", by: "daniel", afterHours: 2 },
      { to: "info_requested", by: "daniel", reason: "Which workshop is the car at now?", afterHours: 6 },
      { to: "in_review", by: "aina", reason: "It is at a panel workshop in Subang Jaya.", afterHours: 9 },
    ],
  },
  {
    claimant: "ahmad", what: "hit_while_parked", incidentHoursAgo: 220, location: "Pasar malam car park, Shah Alam",
    description: "Rear bumper scratched while parked.",
    plate: "BKD 2002", police: true, estimateSen: 60000,
    moves: [
      { to: "in_review", by: "meiling", afterHours: 4 },
      { to: "approved", by: "meiling", reason: "Damage matches photos and police report. Repair approved at a panel workshop.", afterHours: 30 },
    ],
  },
  {
    claimant: "aina", what: "other", incidentHoursAgo: 260, location: "Damansara, Petaling Jaya",
    description: "Small scratch, not sure how it happened.",
    plate: "WXA 1001", police: false, estimateSen: 30000,
    moves: [
      { to: "in_review", by: "daniel", afterHours: 5 },
      { to: "rejected", by: "daniel", reason: "Wear and tear is not covered by this demo policy; no incident could be identified.", afterHours: 40 },
    ],
  },
  {
    claimant: "ahmad", what: "collision", incidentHoursAgo: 90, location: "Jalan Kebun, Klang",
    description: "Motorcycle hit my car door. Rider was okay.",
    plate: "BKE 5005", police: true, estimateSen: 180000,
  },
  {
    claimant: "aina", what: "hit_and_run", incidentHoursAgo: 28, location: "Jalan Universiti, Petaling Jaya",
    description: "Hit from behind and the other car drove away. Tail light broken.",
    // 28 h ago with no police report: the 24 h police deadline is overdue (shows on the manager escalation list).
    plate: "WXE 6006", police: false, estimateSen: 75000,
  },
  {
    claimant: "aina", what: "collision", incidentHoursAgo: 160, location: "NKVE toll plaza",
    description: "Scraped the barrier at the toll. Front left wing damaged.",
    plate: "WXF 7007", police: true, estimateSen: 310000,
    moves: [
      { to: "in_review", by: "meiling", afterHours: 1 },
      { to: "info_requested", by: "meiling", reason: "Please send the toll receipt or the time you passed the toll.", afterHours: 4 },
      { to: "in_review", by: "aina", reason: "I passed around 7.40 in the evening.", afterHours: 20 },
      { to: "approved", by: "meiling", reason: "Time matches toll records. Repair approved.", afterHours: 50 },
    ],
  },
  {
    claimant: "ahmad", what: "collision", incidentHoursAgo: 120, location: "Bulatan Kayangan, Shah Alam",
    description: "Another car cut in at the roundabout and hit my front bumper.",
    plate: "BKF 8008", police: true, estimateSen: 260000,
    moves: [{ to: "in_review", by: "daniel", afterHours: 70 }],
  },
  {
    claimant: "aina", what: "break_in", incidentHoursAgo: 40, location: "Jalan Setia 3/4, Setia Alam",
    description: "Back door was forced open overnight. Laptop and a camera are missing. Lock needs replacing.",
    line: "property", address: "No. 12, Jalan Setia 3/4, Setia Alam", plate: "", police: true, estimateSen: 180000,
  },
  {
    claimant: "ahmad", what: "flood_water", incidentHoursAgo: 60, location: "Taman Sri Muda, Shah Alam",
    description: "A pipe burst in the kitchen and water reached the living room floor. Carpet and cabinets are damaged.",
    line: "property", address: "Lot 45, Jalan Sri Muda 7, Taman Sri Muda, Shah Alam", plate: "",
    moves: [{ to: "in_review", by: "daniel", afterHours: 5 }],
  },
];

const DAY_MS = 24 * HOUR_MS;

/**
 * Fictional policies (P6, D-38; ASSUMED A-13): plates and addresses match the seed claims above. Periods are relative to `now`,
 * so the demo stays "active" whenever it is run. Aina also has one ended policy, which is shown but cannot be chosen.
 */
function seedPolicySpecs(now: Date): Policy[] {
  const day = (offsetDays: number) => malaysiaDay(new Date(now.getTime() + offsetDays * DAY_MS));
  const base = { startsAt: day(-180), endsAt: day(185) };
  return [
    { ...base, id: "pol-ahmad-car", holderId: "ahmad", policyNo: "DEMO-MTR-20021", line: "vehicle", plan: "comprehensive", plate: "BKD 2002", address: "", sumInsuredSen: 8_000_000, excessSen: 40_000, addOns: [] },
    { ...base, id: "pol-ahmad-home", holderId: "ahmad", policyNo: "DEMO-HME-45071", line: "property", plan: "houseowner", plate: "", address: "Lot 45, Jalan Sri Muda 7, Taman Sri Muda, Shah Alam", sumInsuredSen: 45_000_000, excessSen: 100_000, addOns: ["flood"] },
    { ...base, id: "pol-aina-car", holderId: "aina", policyNo: "DEMO-MTR-10011", line: "vehicle", plan: "third_party_fire_theft", plate: "WXA 1001", address: "", sumInsuredSen: 3_500_000, excessSen: 25_000, addOns: [] },
    { ...base, id: "pol-aina-home", holderId: "aina", policyNo: "DEMO-HME-12034", line: "property", plan: "householder", plate: "", address: "No. 12, Jalan Setia 3/4, Setia Alam", sumInsuredSen: 6_000_000, excessSen: 30_000, addOns: [] },
    { id: "pol-aina-old", holderId: "aina", policyNo: "DEMO-HME-08082", line: "property", plan: "householder", plate: "", address: "Unit 8-3, Jalan PJS 8/2, Bandar Sunway", startsAt: day(-395), endsAt: day(-30), sumInsuredSen: 5_000_000, excessSen: 30_000, addOns: [] },
  ];
}

/** Insert the demo policies for holders that exist. Called by seed() and, once, for databases made before policies. */
export function seedPolicies(store: Store, now: Date): void {
  store.tx(() => {
    for (const p of seedPolicySpecs(now)) if (store.getUser(p.holderId)) store.insertPolicy(p);
  });
}

export function seed(store: Store, now: Date): void {
  store.tx(() => SEED_USERS.forEach((u) => store.insertUser(u)));
  seedPolicies(store, now);
  const users = new Map(SEED_USERS.map((u) => [u.id, u]));
  SPECS.forEach((s, i) => {
    const incident = new Date(now.getTime() - s.incidentHoursAgo * HOUR_MS);
    const reportedAt = new Date(incident.getTime() + 1 * HOUR_MS);
    const claim = store.createClaim(
      {
        what: s.what, incidentAt: incident.toISOString(), location: s.location, description: s.description,
        line: s.line ?? "vehicle", plate: s.plate, address: s.address ?? "",
        injured: s.injured ?? false, drivable: s.drivable ?? true, policeReportFiled: s.police ?? false, estimatedSen: s.estimateSen ?? null,
      },
      users.get(s.claimant)!,
      reportedAt,
      `TN-${1001 + i}`,
    );
    for (const m of s.moves ?? []) {
      const by = users.get(m.by)!;
      const r = store.changeStatus(claim.id, m.to, { id: by.id, role: by.role }, m.reason ?? null, new Date(reportedAt.getTime() + m.afterHours * HOUR_MS));
      if (!r.ok) throw new Error(`Seed move refused for ${claim.id}: ${r.message}`);
    }
  });
  store.backfillPolicyLinks(); // same path as an existing database: claimant + plate or address
}
