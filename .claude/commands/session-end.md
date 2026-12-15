---
description: Close out the session: changelog entry, TASKS status, ADRs, doc reconciliation
allowed-tools: Read, Write, Edit, Glob, Grep, Bash
---

Close out this session per CLAUDE.md's mandatory rules. Do not skip a step because the session felt small.

1. Establish what actually changed: `git status` and `git diff` if a repo exists, otherwise the modified files. Do not rely on memory of the conversation.
2. Add an entry at the top of `docs/CHANGELOG.md` (newest first, same format). The **Verified** line names a command that was actually run and its real result. If nothing was run, write "nothing verified this session".
3. Update `TASKS.md`: the phase table, and the verification ledger if something was genuinely verified. Status never rounds up. Code that compiles but was never run is 🔶, not ✅.
4. Any architectural decision made this session becomes an ADR in `docs/DECISIONS.md`, with an id that also appears in `docs/PRD.md` §7. Resolved `ASSUMED:` items are promoted or deleted.
5. If the work diverged from its execution doc, edit that doc to match reality and note it in the changelog's Deviations line.
6. Update the index tables in `docs/plans/README.md` and `docs/execution/README.md` if a doc was added or changed status. A new environment variable goes in `docs/guides/env_setup.md` and `.env.example` now.
7. If AI wrote meaningful code or advice this session, add a draft entry to `AI_JOURNAL.md`. Leave `Why (in our words): —` for a teammate.

Then show me the changelog entry you wrote, and list anything you could not resolve.
