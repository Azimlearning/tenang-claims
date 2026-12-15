# Notifications execution

1. `src/i18n/en.ts`: pinned email copy.
2. `src/notify/messages.ts`: pure builder (recipient, subject, text, HTML).
3. `src/notify/outbox.ts`: table, queue, atomic take, result.
4. `src/notify/transport.ts` and `send.ts`: Mailtrap SMTP or console; never throws.
5. `src/notify/events.ts`, then hooks in the claims, transition and reassign routes.
6. Tests, live run against a local SMTP server, docs.

## See it in Mailtrap
1. Copy the sandbox SMTP username and password from Mailtrap into `.env.local` (`docs/guides/env_setup.md`).
2. Restart `npm run dev`.
3. Report a claim as `aina`. The email shows in the Mailtrap inbox.
