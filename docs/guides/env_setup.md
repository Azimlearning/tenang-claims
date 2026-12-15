# Environment setup — Tenang

> **Security:** never commit a real value. `.env*` is git-ignored except `.env.example`, which holds the names with blank values.
> Never paste a real key into a plan, a changelog entry or a chat. If a key leaks, rotate it.

Last updated: 2026-12-15

---

## Variables

None are required. A clean clone runs in `preset` mode with no keys.

| Variable | Required | Default if unset | Where to get it | Read by | What it changes |
|---|---|---|---|---|---|
| `OPENROUTER_API_KEY` | No | live hop skipped | https://openrouter.ai/keys | `src/ai/providers.ts` | Enables the OpenRouter hop in `live` mode |
| `OPENROUTER_MODEL` | No | `nvidia/nemotron-3.5-super-vl:free` | — | `src/ai/providers.ts` | Model id for the OpenRouter hop (free models rotate, A-07) |
| `ANTHROPIC_API_KEY` | No | live hop skipped | https://console.anthropic.com | `src/ai/providers.ts` | Enables the Anthropic backup hop in `live` mode (paid) |
| `ANTHROPIC_MODEL` | No | `claude-haiku-5-5` | — | `src/ai/providers.ts` | Model id for the Anthropic hop |
| `GENUI_MODE` | No | `preset` | — | `src/genui/source.ts` | `preset` \| `replay` \| `live` \| `rogue` (D-07) |
| `SESSION_SECRET` | No | random per process, with a warning | — | `src/auth/session.ts` | Signs the demo session cookie (A-05) |
| `TENANG_DB_PATH` | No | `./data/tenang.db` | — | `src/db/store.ts` | Location of the SQLite file (D-02) |
| `MAILTRAP_SMTP_USER` | No | emails logged, not sent | Mailtrap sandbox inbox, SMTP credentials | `src/notify/transport.ts` | Sends status emails to the sandbox inbox (D-29) |
| `MAILTRAP_SMTP_PASS` | No | emails logged, not sent | same place | `src/notify/transport.ts` | Needed together with the username |
| `MAILTRAP_SMTP_HOST` / `MAILTRAP_SMTP_PORT` | No | `sandbox.smtp.mailtrap.io` / `2525` | same place | `src/notify/transport.ts` | SMTP server |
| `NOTIFY_FROM` | No | `Tenang Claims <claims@tenang.test>` | — | `src/notify/transport.ts` | Sender shown on emails |
| `APP_BASE_URL` | No | `http://localhost:3000` | — | `src/notify/events.ts` | Links in emails. Set it if the app runs on another port |

---

## Setup

```bash
cp .env.example .env.local      # optional; only if you want live AI
npm ci
npm run dev                     # then open http://localhost:3000
```

Put keys only in `.env.local`. Keys are read on the server only and are never logged.

---

## Rules

- **Never** put a key in client code. Anything inlined into a browser bundle is public.
- **`.env.example` is the documentation.** Add a variable name there the same session you add the variable, and add a row above.
- **Rotate on exposure.** If a key may have left the machine, treat it as leaked.
