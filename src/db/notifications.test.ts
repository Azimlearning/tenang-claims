/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-19
 * Human review: — — (pending)
 */
import { beforeEach, describe, expect, it } from "vitest";
import { seed } from "./seed";
import { Store } from "./store";

let store: Store;
let aina: string; // a claim owned by aina
let ahmad: string; // a claim owned by ahmad
beforeEach(() => {
  store = new Store(":memory:");
  seed(store, new Date("2026-12-15T04:00:00Z"));
  aina = store.listClaimsFor("aina")[0].id;
  ahmad = store.listClaimsFor("ahmad")[0].id;
});

const add = (userId: string, claimId: string, title = "T") => store.addNotification({ userId, claimId, title, body: "Body text here.", source: "template" });

describe("notifications (owner-only)", () => {
  it("lists newest first, own only, with an unread count", () => {
    add("aina", aina, "first");
    add("aina", aina, "second");
    add("ahmad", ahmad, "other");
    expect(store.listNotifications("aina").map((n) => n.title)).toEqual(["second", "first"]);
    expect(store.unreadCount("aina")).toBe(2);
    expect(store.unreadCount("ahmad")).toBe(1);
    expect(store.listNotifications("meiling")).toEqual([]);
  });

  it("refuses to add a notification for someone else's claim", () => {
    expect(add("aina", ahmad)).toBeNull();
    expect(store.unreadCount("aina")).toBe(0);
  });

  it("markRead only touches the caller's own rows", () => {
    const mine = add("aina", aina)!;
    const theirs = add("ahmad", ahmad)!;
    expect(store.markRead("aina", [mine.id, theirs.id])).toBe(1);
    expect(store.unreadCount("aina")).toBe(0);
    expect(store.unreadCount("ahmad")).toBe(1);
    expect(store.markRead("aina", "all")).toBe(0);
    expect(store.markRead("ahmad", "all")).toBe(1);
    expect(store.listNotifications("ahmad")[0].readAt).not.toBeNull();
  });
});
