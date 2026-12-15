/**
 * AI-USAGE: assisted
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-02
 * Human review: — — 
 */
import type { NextConfig } from "next";

// HUMAN-OVERRIDE: create-next-app 16.5 default enabled cacheComponents + partialPrefetching →
// we turn them off: pages read the DB and session cookie on every request, and Cache Components
// forbids the `runtime` export the brief asks for (docs/DECISIONS.md D-20, journal #J-02).
const nextConfig: NextConfig = {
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
