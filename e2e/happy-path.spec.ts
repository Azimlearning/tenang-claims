/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { expect, request as pwRequest, test, type APIRequestContext, type Page } from "@playwright/test";

// Happy path: Aina reports → Mei Ling takes on and asks → Aina answers → Mei Ling approves → tracker shows it.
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
  // 1. Aina reports a claim.
  const aina = await signedIn("u-aina");
  const created = await aina.post("/api/claims", {
    data: {
      what: "hit_while_parked", incidentAt: new Date(Date.now() - 2 * 3600_000).toISOString(), location: "Mall car park, Petaling Jaya",
      description: "Someone scraped my parked car. Door is dented.", plate: "E2E 1234", injured: false, drivable: true,
      policeReportFiled: true, estimate: "850.00",
    },
  });
  expect(created.status()).toBe(201);
  const { claim } = await created.json();
  expect(claim).toMatchObject({ status: "submitted", claimantId: "u-aina", estimatedSen: 85000 });
  const id: string = claim.id;

  // 2. Impossible jump is refused, and Aina cannot take her own claim on.
  const mei = await signedIn("u-meiling");
  expect((await mei.post(`/api/claims/${id}/transition`, { data: { to: "approved", reason: "skip ahead" } })).status()).toBe(409);
  expect((await aina.post(`/api/claims/${id}/transition`, { data: { to: "in_review" } })).status()).toBe(403);

  // 3. Mei Ling takes it on and asks for more information.
  expect((await mei.post(`/api/claims/${id}/transition`, { data: { to: "in_review" } })).status()).toBe(200);
  const ask = await mei.post(`/api/claims/${id}/transition`, { data: { to: "info_requested", reason: "Please send a photo of the damage." } });
  expect(ask.status()).toBe(200);

  // 4. Aina answers; the reason is required.
  expect((await aina.post(`/api/claims/${id}/transition`, { data: { to: "in_review" } })).status()).toBe(400);
  const answer = await aina.post(`/api/claims/${id}/transition`, { data: { to: "in_review", reason: "Photo uploaded to the shared album." } });
  expect(answer.status()).toBe(200);

  // 5. Mei Ling approves with a reason.
  const approve = await mei.post(`/api/claims/${id}/transition`, { data: { to: "approved", reason: "Photos match the report. Repair approved." } });
  expect(approve.status()).toBe(200);

  await Promise.all([aina.dispose(), mei.dispose()]);
  return id;
}

test("happy path through the API: every step is saved in the claim history", async () => {
  const id = await runFlow();
  const aina = await signedIn("u-aina");
  const res = await aina.get(`/api/claims/${id}`);
  expect(res.status()).toBe(200);
  const { claim, history, pins } = await res.json();

  expect(claim.status).toBe("approved");
  expect(history.map((h: { toStatus: string }) => h.toStatus)).toEqual(["submitted", "in_review", "info_requested", "in_review", "approved"]);
  expect(history.map((h: { actorName: string }) => h.actorName)).toEqual(["Aina", "Officer Mei Ling", "Officer Mei Ling", "Aina", "Officer Mei Ling"]);
  expect(history.at(-1).reason).toBe("Photos match the report. Repair approved.");
  expect(pins.holder.kind).toBe("nobody");

  // Another claimant cannot read it (403), and the URL of a missing claim is 404.
  const ahmad = await signedIn("u-ahmad");
  expect((await ahmad.get(`/api/claims/${id}`)).status()).toBe(403);
  expect((await ahmad.get("/api/claims/TN-9999")).status()).toBe(404);
});

async function signInInBrowser(page: Page, userId: string) {
  const res = await page.request.post("/api/auth/login", { data: { username: userId, password: "demo1234" } }); // cookie lands in the browser context
  expect(res.status()).toBe(200);
}

// Needs LANE C's /claim/[id] page. Selectors are role/text based so they survive styling changes.
test("claimant tracker shows Approved and the history rows", async ({ page }) => {
  const id = await runFlow();
  await signInInBrowser(page, "u-aina");
  await page.goto(`/claim/${id}`);

  await expect(page.getByText("Approved").first()).toBeVisible();
  await expect(page.getByText("Photos match the report. Repair approved.")).toBeVisible();
  await expect(page.getByText("Photo uploaded to the shared album.")).toBeVisible();
  await expect(page.getByText("Please send a photo of the damage.")).toBeVisible();
  await expect(page.getByText("Officer Mei Ling").first()).toBeVisible();
});
