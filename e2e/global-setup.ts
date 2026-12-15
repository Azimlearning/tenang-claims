/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-B
 * Human review: — — (pending)
 */
import { rmSync } from "node:fs";

// Start every run from a fresh database; the app seeds it on first request.
export default function globalSetup() {
  for (const suffix of ["", "-wal", "-shm", "-journal"]) rmSync(`./data/e2e.db${suffix}`, { force: true });
}
