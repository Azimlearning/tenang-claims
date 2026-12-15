/**
 * Secret-literal guard: PreToolUse hook on Write / Edit / MultiEdit.
 *
 * Reads Claude Code hook JSON from stdin. Scans the content being written for
 * key-shaped literals. On a match it exits 2 with a fix message, so the model
 * self-corrects. Ported from the newproject check_secrets.py (Python) to Node.
 *
 * Standard library only (ESM). Fails open: bad JSON never blocks work.
 */

import { readFileSync } from "node:fs";
import { basename } from "node:path";

// Patterns trimmed to the providers this project uses (D-18, D-19).
const PATTERNS = [
  { label: "OpenRouter API key", re: /sk-or-v1-[A-Za-z0-9]{20,}/ },
  { label: "Anthropic API key", re: /sk-ant-[A-Za-z0-9_-]{20,}/ },
  {
    label: "High-entropy literal near key/secret/token/password",
    re: /(?:api[_-]?key|secret|token|password)[^A-Za-z0-9\n]{1,8}[A-Za-z0-9+/=_-]{32,}/i,
  },
  { label: "Private key block", re: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/ },
];

const FIX_LINES = [
  "  - Local dev: put the value in .env.local (git-ignored) and read it with process.env.",
  "  - Name the variable in .env.example and docs/guides/env_setup.md (no value).",
  "  - Never hard-code a key in source, docs, tests or logs.",
];

const ALLOW_MARK = "pragma: allowlist secret";
const ALLOWED_BASENAMES = new Set(["check_secrets.mjs"]);
const ALLOWED_PREFIXES = [".env"];
const SKIP_SUBSTRINGS = ["node_modules/", "/vendor/", ".lock", "-lock.json"];

function extract(data) {
  const tool = data.tool_name ?? "";
  const ti = data.tool_input ?? {};
  const path = ti.file_path ?? "?";
  if (tool === "Write") return [path, ti.content ?? ""];
  if (tool === "Edit") return [path, ti.new_string ?? ""];
  if (tool === "MultiEdit") {
    const edits = Array.isArray(ti.edits) ? ti.edits : [];
    return [path, edits.map((e) => e?.new_string ?? "").join("\n")];
  }
  return null;
}

function main() {
  let raw = "";
  try {
    raw = readFileSync(0, "utf8");
  } catch {
    return 0; // no stdin: pass through
  }

  let data;
  try {
    data = raw.trim() ? JSON.parse(raw) : {};
  } catch (e) {
    console.error(`[check_secrets] warning: malformed hook JSON (${e.message}); pass-through.`);
    return 0; // fail open
  }
  if (!data || typeof data !== "object") return 0;

  const pair = extract(data);
  if (!pair) return 0;
  const [path, content] = pair;

  const norm = String(path).replace(/\\/g, "/");
  const base = basename(norm);
  if (ALLOWED_BASENAMES.has(base) || ALLOWED_PREFIXES.some((p) => base.startsWith(p))) return 0;
  if (SKIP_SUBSTRINGS.some((frag) => norm.includes(frag))) return 0;

  const lines = String(content)
    .split(/\r?\n/)
    .filter((ln) => !ln.includes(ALLOW_MARK));

  const findings = [];
  for (const { label, re } of PATTERNS) {
    const hits = [];
    for (let i = 0; i < lines.length && hits.length < 3; i++) {
      if (re.test(lines[i])) hits.push({ line: i + 1, text: lines[i].trim().slice(0, 160) });
    }
    if (hits.length) findings.push({ label, hits });
  }
  if (findings.length === 0) return 0;

  const out = [`BLOCKED: secret literal detected in ${path}`, ""];
  for (const { label, hits } of findings) {
    out.push(`  ${label}:`);
    for (const h of hits) out.push(`    line ${h.line}: ${h.text}`);
    out.push("");
  }
  out.push("Fix:", ...FIX_LINES, "", `False positive? Append '# ${ALLOW_MARK}' to that line. Use sparingly.`);
  console.error(out.join("\n"));
  return 2;
}

process.exitCode = main();
