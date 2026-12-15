/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { countdown, infoReplyDue, kfkNoticeDue, policeReportDue } from "./deadlines";

// Dates are fixed; 2026-12-15 is a Tuesday. Times in Z; Malaysia is UTC+8.
describe("police report: 24 hours from the incident", () => {
  it("adds exactly 24 h", () => {
    expect(policeReportDue(new Date("2026-12-15T02:30:00Z")).toISOString()).toBe("2026-12-16T02:30:00.000Z");
  });
});

describe("knock-for-knock notice: 7 working days (ASSUMED A-02)", () => {
  // Friday 11 Dec 10:00 MYT. Count Mon 14, Tue 15, Wed 16, Thu 17, Fri 18, Mon 21, Tue 22 → due end of Tue 22 Dec MYT.
  const DUE_TUE_22 = "2026-12-22T15:59:59.000Z";
  it("Friday incident skips the weekend", () => {
    expect(kfkNoticeDue(new Date("2026-12-11T02:00:00Z")).toISOString()).toBe(DUE_TUE_22);
  });
  it("Saturday and Sunday incidents give the same due date", () => {
    expect(kfkNoticeDue(new Date("2026-12-12T02:00:00Z")).toISOString()).toBe(DUE_TUE_22);
    expect(kfkNoticeDue(new Date("2026-12-13T02:00:00Z")).toISOString()).toBe(DUE_TUE_22);
  });
  it("judges the weekend in Malaysia time, not UTC", () => {
    // Fri 11 Dec 17:00Z = Sat 12 Dec 01:00 MYT → treated as a Saturday.
    expect(kfkNoticeDue(new Date("2026-12-11T17:00:00Z")).toISOString()).toBe(DUE_TUE_22);
  });
  it("Monday incident is due end of the following Wednesday week", () => {
    // Tue15 W16 T17 F18 Mon21 Tue22 Wed23
    expect(kfkNoticeDue(new Date("2026-12-14T02:00:00Z")).toISOString()).toBe("2026-12-23T15:59:59.000Z");
  });
  it("is always a weekday end-of-day (23:59:59 MYT)", () => {
    const due = kfkNoticeDue(new Date("2026-12-15T05:00:00Z"));
    expect(new Date(due.getTime() + 8 * 3600_000).toISOString().slice(11, 19)).toBe("23:59:59");
  });
});

describe("reply to an info request: 7 days (ASSUMED A-03)", () => {
  it("adds 7 days", () => {
    expect(infoReplyDue(new Date("2026-12-15T04:00:00Z")).toISOString()).toBe("2026-12-22T04:00:00.000Z");
  });
});

describe("countdown text", () => {
  const now = new Date("2026-12-15T04:00:00Z");
  const at = (ms: number) => new Date(now.getTime() + ms);
  const H = 3600_000, M = 60_000, D = 24 * H;
  it("hours and minutes left", () => expect(countdown(at(5 * H + 12 * M), now)).toMatchObject({ text: "5 h 12 min left", overdue: false }));
  it("minutes only under an hour", () => expect(countdown(at(45 * M), now).text).toBe("45 min left"));
  it("days and hours from a day up", () => expect(countdown(at(2 * D + 3 * H), now).text).toBe("2 d 3 h left"));
  it("overdue", () => {
    const c = countdown(at(-(2 * H + 5 * M)), now);
    expect(c.overdue).toBe(true);
    expect(c.text).toBe("overdue by 2 h 5 min");
    expect(c.msLeft).toBeLessThan(0);
  });
  it("exactly due is not overdue", () => expect(countdown(now, now)).toMatchObject({ overdue: false, text: "0 min left" }));
});
