/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-21
 * Human review: — — (pending)
 */
import { z } from "zod";
import { extractStory } from "@/ai/extract";
import { requireRole } from "@/auth/guard";
import { apiHandler, json, parseBody } from "@/server/http";
import { limitAiCalls } from "@/server/ratelimit";
import { serverNow } from "@/app/api/_lib/common";

// "Tell your story" (D-35): story text in, SUGGESTIONS for the report form out. Writes nothing and creates no claim.
// extractStory never throws; with no AI keys or a failed call it answers from the offline extraction, labelled by source.
const ExtractBody = z.object({ text: z.string().trim().min(1).max(2000) });

export const POST = apiHandler(async (req: Request) => {
  const user = await requireRole("claimant");
  const { text } = await parseBody(req, ExtractBody);
  limitAiCalls("extract", user.id);
  return json(await extractStory(text, serverNow()));
});
