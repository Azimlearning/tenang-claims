/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { STATUSES, TRANSITIONS } from "../core/status";
import { buildEmail, claimLink, escapeHtml, kindForMove, userEmail, type BuildInput } from "./messages";

const base: BuildInput = {
  kind: "approved",
  claimId: "TN-1013",
  status: "approved",
  recipient: { id: "aina", name: "Aina", role: "claimant" },
  actorName: "Officer Mei Ling",
  quote: "Photos and police report match the damage.",
  baseUrl: "http://localhost:3000/",
};

describe("kindForMove", () => {
  it("gives exactly one email for every legal move in the transition table", () => {
    for (const t of TRANSITIONS) expect(kindForMove(t.from, t.to), `${t.from}→${t.to}`).not.toBeNull();
  });
  it("sends the claimant's answer to the assignee, everything else to the claimant", () => {
    expect(kindForMove("info_requested", "in_review")).toEqual({ kind: "answered", audience: "assignee" });
    expect(kindForMove("in_review", "info_requested")).toEqual({ kind: "info_requested", audience: "claimant" });
    expect(kindForMove("submitted", "in_review")).toEqual({ kind: "in_review", audience: "claimant" });
  });
  it("gives no email for a move that is not in the table", () => {
    for (const from of STATUSES)
      for (const to of STATUSES)
        if (!TRANSITIONS.some((t) => t.from === from && t.to === to)) expect(kindForMove(from, to)).toBeNull();
  });
});

describe("buildEmail", () => {
  it("addresses a fake .test mailbox and links to the claimant tracker", () => {
    const e = buildEmail(base);
    expect(e.to).toBe("aina@example.test");
    expect(e.recipientId).toBe("aina");
    expect(e.text).toContain("http://localhost:3000/claim/TN-1013");
    expect(e.html).toContain('href="http://localhost:3000/claim/TN-1013"');
    expect(e.text).toContain("Officer Mei Ling approved your claim");
    expect(e.text).toContain("Photos and police report match the damage.");
    expect(e.text).toContain("Status: Approved");
  });

  it("links officers to the officer claim page", () => {
    const e = buildEmail({ ...base, kind: "answered", status: "in_review", recipient: { id: "meiling", name: "Officer Mei Ling", role: "officer" }, actorName: "Aina" });
    expect(e.text).toContain("http://localhost:3000/officer/claim/TN-1013");
  });

  it("builds the subject only from the claim id and pinned text, never from user text", () => {
    const e = buildEmail({ ...base, quote: "evil\r\nBcc: victim@example.com" });
    expect(e.subject).toBe("[Tenang] TN-1013: Your claim has been approved");
    expect(e.subject).not.toMatch(/[\r\n]/);
  });

  it("escapes user text in the HTML part", () => {
    const e = buildEmail({ ...base, quote: `<script>alert("x")</script>`, actorName: "<b>Bad</b>" });
    expect(e.html).not.toContain("<script>");
    expect(e.html).not.toContain("<b>Bad</b>");
    expect(e.html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  });

  it("adds the reply-within-7-days rule to info requests only", () => {
    expect(buildEmail({ ...base, kind: "info_requested", status: "info_requested" }).text).toContain("within 7 days");
    expect(buildEmail(base).text).not.toContain("within 7 days");
  });

  it("always carries the no-promise footer", () => {
    for (const kind of ["received", "in_review", "info_requested", "answered", "approved", "rejected", "reassigned"] as const) {
      expect(buildEmail({ ...base, kind }).text).toContain("Nothing in this email confirms cover");
    }
  });

  it("leaves no unfilled placeholders", () => {
    for (const kind of ["received", "in_review", "info_requested", "answered", "approved", "rejected", "reassigned"] as const) {
      const e = buildEmail({ ...base, kind });
      expect(e.text).not.toMatch(/\{\w+\}/);
    }
  });
});

describe("helpers", () => {
  it("userEmail strips anything that is not safe in a local part", () => {
    expect(userEmail("meiling")).toBe("meiling@example.test");
    expect(userEmail("a b<c>@d")).toBe("abcd@example.test");
  });
  it("claimLink trims a trailing slash and encodes the id", () => {
    expect(claimLink("http://x/", "TN 1", "claimant")).toBe("http://x/claim/TN%201");
  });
  it("escapeHtml covers the five special characters", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });
});
