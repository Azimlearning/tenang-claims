---
description: Write the plan and execution doc pair required before building
argument-hint: [what you want to build]
allowed-tools: Read, Write, Glob, Grep, Bash
---

Produce the plan and execution pair that CLAUDE.md requires before any non-trivial implementation, for: $ARGUMENTS

First read `TASKS.md`, `docs/PRD.md`, `docs/DECISIONS.md` and the code this would touch. Check whether a plan already covers it. If one does, say so instead of writing a duplicate.

Write two files that match the structure of the existing docs in those folders:
- `docs/plans/YYYY-MM-DD-<slug>.md`: what and why. Scope in and out, with reasons; approach; a risk table with honest confidence levels; a definition of done phrased as observable facts.
- `docs/execution/YYYY-MM-DD-<slug>.md`: how and in what order. Numbered tasks, each naming the files it touches and its own **Verify** step with a real command and expected result.

Where a task depends on an external library, its first step is "read the actual docs, types or source". Do not encode an API from memory. For Next.js, read `node_modules/next/dist/docs/` first.

Do not implement anything. Return both paths and the task order.
