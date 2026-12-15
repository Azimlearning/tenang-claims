---
description: Where is this project actually at?
allowed-tools: Read, Glob, Grep, Bash
---

Tell me where Tenang actually stands.

Read `TASKS.md`, the last few entries of `docs/CHANGELOG.md`, and any in-progress execution doc in `docs/execution/`. Then check reality: `git log --oneline -10` and `git status` if a repo exists, and the code for the current phase.

Report:
- Current phase, and what is genuinely done versus claimed done
- Anything TASKS.md marks ✅ that the code or the verification ledger does not support. Flag this loudly. It is the failure mode this file exists to catch.
- Open `ASSUMED:` items and blockers
- The single next action

Be blunt about drift. "TASKS is ahead of reality in two places" is the whole point of running this.
