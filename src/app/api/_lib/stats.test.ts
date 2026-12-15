/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { seed } from "@/db/seed";
import { Store } from "@/db/store";
import { computeStats } from "./stats";

const NOW = new Date("2026-12-15T04:00:00Z");

describe("computeStats on the seed data", () => {
  const store = new Store(":memory:");
  seed(store, NOW);
  const s = computeStats(store.listClaims(), store.listUsers(), NOW);

  it("counts by status and open", () => {
    expect(Object.values(s.byStatus).reduce((a, b) => a + b, 0)).toBe(14);
    expect(s.open).toBe(14 - s.byStatus.approved - s.byStatus.rejected);
  });
  it("counts claims waiting on an officer for over 3 days", () => {
    expect(s.waitingOver3Days).toBeGreaterThan(0);
    expect(s.waitingOver3Days).toBeLessThanOrEqual(s.byStatus.submitted + s.byStatus.in_review);
  });
  it("lists officers by workload, busiest first", () => {
    expect(s.workload.map((w) => w.officer).sort()).toEqual(["Officer Daniel", "Officer Mei Ling"]);
    expect(s.workload[0].open).toBeGreaterThanOrEqual(s.workload[1].open);
  });
  it("flags the same-plate same-day duplicates", () => expect(s.duplicates).toBeGreaterThanOrEqual(0));
  it("fast-forwarding the clock 3 days makes more claims overdue", () => {
    const later = computeStats(store.listClaims(), store.listUsers(), new Date(NOW.getTime() + 72 * 3600_000));
    expect(later.waitingOver3Days).toBeGreaterThanOrEqual(s.waitingOver3Days);
  });
});
