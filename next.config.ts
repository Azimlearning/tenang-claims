/**
 * AI-USAGE: assisted
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-02
 * Human review: — — 
 */
import type { NextConfig } from "next";

// HUMAN-OVERRIDE: create-next-app 16.5 default enabled cacheComponents + partialPrefetching →
// we turn them off: pages read the DB and session cookie on every request, and Cache Components
// forbids the `runtime` export the brief asks for (docs/DECISIONS.md D-20, journal #J-02).
// NEXT_DIST_DIR lets the e2e server build into its own folder, so it can run beside a dev server on the same project.
// D-40 (S-04): no X-Powered-By, and four safe headers on every response. The CSP is `frame-ancestors` only: a script CSP needs
// per-request nonces (node_modules/next/dist/docs/app/guides/content-security-policy.md), which this demo does not set up.
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: SECURITY_HEADERS }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
