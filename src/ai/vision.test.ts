/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-20
 * Human review: — — (pending)
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { missingAngles, type PhotoNote } from "../core/photos";
import { PHOTO_ANGLES } from "../genui/plan";
import { anthropicUserContent, callJsonChain, jsonSchemaOf, openRouterUserContent } from "./providers";
import { describePhoto, PhotoNoteSchema } from "./vision";

const BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const good = { seen: "A grey car with a dented rear bumper.", damage: ["dented rear bumper"], looksLikeVehicle: true, suggestedAngles: ["Front"], anglesShown: ["Back"], confidence: "high" };
const say = (o: object) => ({ openrouter: async () => JSON.stringify({ ...good, ...o }), anthropic: null });

beforeEach(() => void vi.spyOn(console, "warn").mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe("describePhoto", () => {
  it("drops text about cover, money or fault and sets needsReview", async () => {
    const n = await describePhoto(BYTES, "image/jpeg", {}, say({ seen: "The car is covered and we will pay for it.", damage: ["dent, repair cost is high", "scratched door", "bent bumper, 3 dents"] }));
    expect(n.seen).toBe("Photo received.");
    expect(n.damage).toEqual(["scratched door"]);
    expect(n.needsReview).toBe(true);
    expect(n.source).toBe("openrouter");
  });

  it("returns the offline mock when no key is configured, and never throws", async () => {
    const n = await describePhoto(BYTES, "image/jpeg", {}, { openrouter: null, anthropic: null });
    expect(n).toMatchObject({ seen: "Photo received.", damage: [], source: "mock", needsReview: false });
    const boom = await describePhoto(BYTES, "image/jpeg", {}, { openrouter: async () => { throw new Error("x"); }, anthropic: null });
    expect(boom.source).toBe("fallback");
    expect(boom.needsReview).toBe(true);
  });

  it("keeps a clean answer and a not-a-vehicle flag", async () => {
    const n = await describePhoto(BYTES, "image/png", { what: "Collision", description: "Hit at a junction." }, say({ looksLikeVehicle: false, anglesShown: ["Front"] }));
    expect(n.looksLikeVehicle).toBe(false);
    expect(n.anglesShown).toEqual([]); // a non-vehicle photo never counts as covering an angle
    expect(n.needsReview).toBe(false);
  });
});

describe("schema and angles", () => {
  it("rejects an angle that is not a recommended one", () => {
    expect(PhotoNoteSchema.safeParse(good).success).toBe(true);
    expect(PhotoNoteSchema.safeParse({ ...good, suggestedAngles: ["Roof"] }).success).toBe(false);
    expect(PhotoNoteSchema.safeParse({ ...good, damage: ["a", "b", "c", "d", "e"] }).success).toBe(false);
  });

  it("computes the missing angles in code: all angles minus those shown by vehicle photos", () => {
    const note = (anglesShown: string[], looksLikeVehicle = true) => ({ anglesShown, looksLikeVehicle }) as PhotoNote;
    expect(missingAngles([], PHOTO_ANGLES)).toEqual(PHOTO_ANGLES);
    expect(missingAngles([note(["Front", "Back"]), null, note(["Number plate"])], PHOTO_ANGLES)).toEqual(["Damaged side close-up", "The scene"]);
    expect(missingAngles([note(["Front"], false)], PHOTO_ANGLES)).toEqual(PHOTO_ANGLES);
  });
});

describe("image support in the provider chain", () => {
  it("builds an image part for OpenRouter (data URL) and for Anthropic (base64 block), and text-only stays a string", () => {
    const image = { bytes: BYTES, mime: "image/jpeg" as const };
    const b64 = Buffer.from(BYTES).toString("base64");
    expect(openRouterUserContent("hi", image)).toEqual([{ type: "text", text: "hi" }, { type: "image_url", image_url: { url: `data:image/jpeg;base64,${b64}` } }]);
    expect(anthropicUserContent("hi", image)).toEqual([{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } }, { type: "text", text: "hi" }]);
    expect(openRouterUserContent("hi")).toBe("hi");
    expect(anthropicUserContent("hi")).toBe("hi");
  });

  it("hands the image to each hop's call, and only when the request has one", async () => {
    const seen: Array<{ hop: string; image: unknown }> = [];
    const schema = PhotoNoteSchema;
    const deps = {
      openrouter: async (p: { image?: unknown }) => { seen.push({ hop: "or", image: p.image }); return "not json"; },
      anthropic: async (p: { image?: unknown }) => { seen.push({ hop: "an", image: p.image }); return good; },
    };
    const image = { bytes: BYTES, mime: "image/webp" as const };
    const r = await callJsonChain({ system: "s", user: "u", schema, jsonSchema: jsonSchemaOf(schema), toolName: "t", image }, deps);
    expect(r?.source).toBe("anthropic");
    expect(seen.filter((s) => s.hop === "or").every((s) => s.image === image)).toBe(true);
    expect(seen.find((s) => s.hop === "an")?.image).toBe(image);
    seen.length = 0;
    await callJsonChain({ system: "s", user: "u", schema, jsonSchema: jsonSchemaOf(schema), toolName: "t" }, deps);
    expect(seen.every((s) => s.image === undefined)).toBe(true);
  });
});
