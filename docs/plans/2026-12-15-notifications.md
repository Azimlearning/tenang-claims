# Notifications · Email on every status change

**Date:** 2026-12-15 · **Owner:** Afif2473 · **Status:** built (D-29)

The plan was approved in the working session before coding; this file was written up afterwards.

## Why
Official bonus item: "Notifications when the status changes". In the brief, Sam is told "we'll email you" and hears nothing for a week.

## Approach
1. The route commits the status change first, then writes an email row to an outbox table (`notifications`).
2. After the HTTP response, `sendPending` sends the row over SMTP to the Mailtrap sandbox and records the result.
3. With no credentials, the email is logged to the console and the row is marked `logged`.

| Event | Who gets the email |
|---|---|
| Claim reported | Claimant |
| Submitted → In Review | Claimant |
| In Review → Info Requested | Claimant (with the officer's question) |
| Info Requested → In Review | Assigned officer (with the answer) |
| In Review → Approved / Rejected | Claimant (with the reason) |
| Manager reassigns | New officer (with the reason) |

## Out of scope
In-app bell, SMS or push, real email addresses, a background retry worker.

## Done means
Tests, typecheck and lint pass; each event above reaches the right person in a live run; an illegal jump sends nothing; a dead mail server does not affect the claim.
