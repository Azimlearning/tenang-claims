/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-06
 * Human review: — — (pending)
 */
import { z } from "zod";
import { HttpError } from "../auth/guard";

// Small helpers so every route handler validates with Zod and maps errors to plain JSON.

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

export function apiError(status: number, message: string, field?: string): Response {
  return Response.json(field ? { error: message, field } : { error: message }, { status });
}

export async function parseBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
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
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return apiError(e.status, e.message);
      console.error("[tenang] unhandled API error:", (e as Error).message);
      return apiError(500, "Something went wrong.");
    }
  };
}
