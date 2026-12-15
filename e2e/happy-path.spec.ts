/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B, AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
import { expect, request as pwRequest, test, type APIRequestContext, type Page } from "@playwright/test";

// Happy path: Ahmad reports (under his own car policy, D-38) → Mei Ling takes on and asks → Ahmad answers → Mei Ling approves → tracker shows it.
//
// STATUS: when this was written the pages (LANE C/D) did not exist yet, so every step goes through the real
// HTTP API (same server, same cookies, same guards). Only the final tracker check uses the browser UI.
// Once the pages exist, swap the steps for getByRole/getByLabel clicks; the assertions stay the same.

const BASE = "http://localhost:3200";

async function signedIn(userId: string): Promise<APIRequestContext> {
  const ctx = await pwRequest.newContext({ baseURL: BASE });
  const res = await ctx.post("/api/auth/login", { data: { username: userId, password: "demo1234" } });
  expect(res.status()).toBe(200);
  return ctx;
}

/** Runs the whole flow through the API and returns the claim id. */
async function runFlow(): Promise<string> {
  // 1. Ahmad reports a claim under his comprehensive car policy (seeded as pol-ahmad-car). The plate comes from the policy.
  const claimant = await signedIn("ahmad");
  const created = await claimant.post("/api/claims", {
    data: {
      policyId: "pol-ahmad-car", what: "hit_while_parked", incidentAt: new Date(Date.now() - 2 * 3600_000).toISOString(), location: "Mall car park, Shah Alam",
      description: "Someone scraped my parked car. Door is dented.", injured: false, drivable: true,
      policeReportFiled: true, estimate: "850.00",
    },
  });
  expect(created.status()).toBe(201);
  const { claim } = await created.json();
  expect(claim).toMatchObject({ status: "submitted", claimantId: "ahmad", policyId: "pol-ahmad-car", plate: "BKD 2002", estimatedSen: 85000 });
  const id: string = claim.id;

  // 2. Impossible jump is refused, and Ahmad cannot take his own claim on.
  const mei = await signedIn("meiling");
  expect((await mei.post(`/api/claims/${id}/transition`, { data: { to: "approved", reason: "skip ahead" } })).status()).toBe(409);
  expect((await claimant.post(`/api/claims/${id}/transition`, { data: { to: "in_review" } })).status()).toBe(403);

  // 3. Mei Ling takes it on and asks for more information.
  expect((await mei.post(`/api/claims/${id}/transition`, { data: { to: "in_review" } })).status()).toBe(200);
  const ask = await mei.post(`/api/claims/${id}/transition`, { data: { to: "info_requested", reason: "Please send a photo of the damage." } });
  expect(ask.status()).toBe(200);

  // 4. Ahmad answers; the reason is required.
  expect((await claimant.post(`/api/claims/${id}/transition`, { data: { to: "in_review" } })).status()).toBe(400);
  const answer = await claimant.post(`/api/claims/${id}/transition`, { data: { to: "in_review", reason: "Photo uploaded to the shared album." } });
  expect(answer.status()).toBe(200);

  // 5. Mei Ling approves with a reason.
  const approve = await mei.post(`/api/claims/${id}/transition`, { data: { to: "approved", reason: "Photos match the report. Repair approved." } });
  expect(approve.status()).toBe(200);

  await Promise.all([claimant.dispose(), mei.dispose()]);
  return id;
}

test("happy path through the API: every step is saved in the claim history", async () => {
  const id = await runFlow();
  const claimant = await signedIn("ahmad");
  const res = await claimant.get(`/api/claims/${id}`);
  expect(res.status()).toBe(200);
  const { claim, history, pins } = await res.json();

  expect(claim.status).toBe("approved");
  expect(history.map((h: { toStatus: string }) => h.toStatus)).toEqual(["submitted", "in_review", "info_requested", "in_review", "approved"]);
  expect(history.map((h: { actorName: string }) => h.actorName)).toEqual(["Pakcik Ahmad", "Officer Mei Ling", "Officer Mei Ling", "Pakcik Ahmad", "Officer Mei Ling"]);
  expect(history.at(-1).reason).toBe("Photos match the report. Repair approved.");
  expect(pins.holder.kind).toBe("nobody");

  // Another claimant cannot read it (403), and the URL of a missing claim is 404.
  const other = await signedIn("aina");
  expect((await other.get(`/api/claims/${id}`)).status()).toBe(403);
  expect((await other.get("/api/claims/TN-9999")).status()).toBe(404);
});

async function signInInBrowser(page: Page, userId: string) {
  const res = await page.request.post("/api/auth/login", { data: { username: userId, password: "demo1234" } }); // cookie lands in the browser context
  expect(res.status()).toBe(200);
}

// The officer's reason can show twice (history row and the "Officer Mei Ling says" note), so these use .first().
// Needs LANE C's /claim/[id] page. Selectors are role/text based so they survive styling changes.
test("claimant tracker shows Approved and the history rows", async ({ page }) => {
  const id = await runFlow();
  await signInInBrowser(page, "ahmad");
  await page.goto(`/claim/${id}`);

  await expect(page.getByText("Approved").first()).toBeVisible();
  await expect(page.getByText("Photos match the report. Repair approved.").first()).toBeVisible();
  await expect(page.getByText("Photo uploaded to the shared album.").first()).toBeVisible();
  await expect(page.getByText("Please send a photo of the damage.").first()).toBeVisible();
  await expect(page.getByText("Officer Mei Ling").first()).toBeVisible();
});
