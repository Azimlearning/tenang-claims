/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;

// The e2e server uses its own SQLite file. The DB is deleted in globalSetup, and the web server is a
// PROJECT server, which Playwright starts AFTER globalSetup, so the file is never open while it is deleted.
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: process.env.E2E_CHANNEL || undefined }, // E2E_CHANNEL=chrome uses the installed Chrome instead of Playwright's own download
      webServer: {
        command: `npm run dev -- -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !!process.env.E2E_REUSE_SERVER, // set when a server is already running on the e2e port
        timeout: 120_000,
        env: { MAILTRAP_SMTP_USER: "", MAILTRAP_SMTP_PASS: "", /* no real sandbox emails from tests: the console mailer is used */ NEXT_DIST_DIR: ".next-e2e", TENANG_DB_PATH: "./data/e2e.db", SESSION_SECRET: "e2e-only-secret", GENUI_MODE: "preset" },
      },
    },
  ],
});
