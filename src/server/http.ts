/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending)
 */
import { z } from "zod";
import { HttpError } from "../auth/guard";
import { t } from "../i18n/en";

// Small helpers so every route handler validates with Zod and maps errors to plain JSON.

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

export function apiError(status: number, message: string, field?: string): Response {
  return Response.json(field ? { error: message, field } : { error: message }, { status });
}

const STATE_CHANGING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Same-origin check for state-changing requests (S-13, D-40). If the browser sent an Origin header, its host must equal the
 * Host header; otherwise 403. No Origin header (curl, server-side tests, some same-origin requests) is allowed:
 * this is a second line behind SameSite=Lax, not a CSRF token.
 */
export function checkSameOrigin(req: Request): void {
  if (!STATE_CHANGING.has(req.method.toUpperCase())) return;
  const origin = req.headers.get("origin");
  if (origin === null) return;
  const host = req.headers.get("host") ?? new URL(req.url).host;
  let originHost: string | null = null;
  try {
    originHost = new URL(origin).host;
  } catch {
    originHost = null; // "null" or junk
  }
  if (originHost === null || originHost.toLowerCase() !== host.toLowerCase()) throw new HttpError(403, t("origin.err"));
}

export async function parseBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  // S-13: a cross-site form post cannot send application/json without a preflight, so insist on it.
  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (type !== "application/json") throw new HttpError(415, "Send the body as application/json.");
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Body must be JSON.");
  }
  const r = schema.safeParse(raw);
  if (!r.success) {
    const i = r.error.issues[0];
    throw new HttpError(400, `Invalid input: ${i.path.join(".") || "body"} — ${i.message}`);
  }
  return r.data;
}

/** Wrap a handler: HttpError → its status; anything else → 500 without leaking internals. */
export function apiHandler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      if (args[0] instanceof Request) checkSameOrigin(args[0]);
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return apiError(e.status, e.message);
      console.error("[tenang] unhandled API error:", (e as Error).message);
      return apiError(500, "Something went wrong.");
    }
  };
}
