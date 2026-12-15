/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-21, AI_JOURNAL.md#J-24
 * Human review: — — (pending)
 */
"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mic, Sparkles, Square } from "lucide-react";
import type { ExtractField, ExtractResult } from "../../ai/extract";
import { INCIDENT_LABEL } from "../../core/types";
import { fmtDateTime, toLocalInput } from "../claimant/format";
import { Button, Card, cx } from "../ui/primitives";
import { FIELD_META } from "./fieldMeta";
import { useReportForm } from "./reportForm";

// "Tell your story" (D-35). The claimant speaks or types what happened; the AI suggests answers for the form.
// Sits above the form (outside the AI plan, so a plan cannot remove it). It only fills fields that are still
// empty, lists what it filled with a "Change" link each, and never submits anything.

// The Web Speech API is not in TypeScript's DOM types, so the small part we use is described here.
interface SpeechAlt { transcript: string }
interface SpeechResult { isFinal: boolean; 0: SpeechAlt }
interface SpeechEvent { resultIndex: number; results: { length: number; [i: number]: SpeechResult } }
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type RecognitionCtor = new () => Recognition;
const speechCtor = (): RecognitionCtor | null => {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const subscribeNever = () => () => {};

const MIC_ERRORS: Record<string, string> = {
  "not-allowed": "Tenang cannot use your microphone. Allow the microphone in your browser, or type your story instead.",
  "service-not-allowed": "Your browser blocked speech to text. You can type your story instead.",
  "audio-capture": "We could not find a microphone. You can type your story instead.",
  "no-speech": "We did not hear anything. Press the microphone and try again, closer to the microphone.",
  network: "Your browser's speech service could not be reached. You can type your story instead.",
};

interface Applied { field: ExtractField; label: string; value: string; check: boolean }

const FIELD_FOR_DOM: Record<ExtractField, string> = { what: "what", when: "when", where: "where", plate: "plate", injured: "injured", drivable: "drivable", police: "police", description: "description" };
const FIELD_NAME: Record<ExtractField, string> = {
  what: "What happened", when: "When", where: "Where", plate: "Number plate", injured: "Anyone hurt", drivable: "Car can be driven", police: "Police report made", description: "Your words",
};
const yn = (v: string) => (v === "yes" ? "Yes" : "No");

export default function TellYourStory() {
  const form = useReportForm();
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  // false on the server and on the first client render, so they match; then the real answer.
  const supported = useSyncExternalStore(subscribeNever, () => speechCtor() !== null, () => false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState<Applied[] | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const valuesRef = useRef(form?.values);
  const setRef = useRef(form?.set);
  const [initialWhen] = useState(() => form?.values.when ?? null); // "When" starts as the current time: that counts as empty
  useEffect(() => {
    valuesRef.current = form?.values;
    setRef.current = form?.set;
  });

  useEffect(() => () => rec.current?.abort(), []);

  const stopListening = useCallback(() => {
    rec.current?.stop();
    setListening(false);
    setInterim("");
  }, []);

  const startListening = useCallback(() => {
    const Ctor = speechCtor();
    if (!Ctor) return;
    setError(null);
    const begin = (lang: string) => {
    const old = rec.current;
    rec.current = null; // the old one's events are ignored
    old?.abort();
    const r = new Ctor();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      if (rec.current !== r) return;
      let live = "";
      let done = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) done += res[0].transcript;
        else live += res[0].transcript;
      }
      if (done) setText((t) => `${t}${t && !/\s$/.test(t) ? " " : ""}${done.trim()}`.slice(0, 2000));
      setInterim(live);
    };
    r.onerror = (e) => {
      if (rec.current !== r) return;
      if (e.error === "language-not-supported" && lang !== "en-US") {
        begin("en-US"); // en-MY is not offered everywhere
        return;
      }
      if (e.error !== "aborted") setError(MIC_ERRORS[e.error] ?? "The microphone stopped. You can try again or type your story instead.");
      setListening(false);
      setInterim("");
    };
    r.onend = () => {
      if (rec.current !== r) return;
      setListening(false);
      setInterim("");
    };
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      setError("The microphone could not start. You can type your story instead.");
    }
    };
    begin("en-MY");
  }, []);

  if (!form) return null;

  const focusField = (field: ExtractField) => {
    const root = document.querySelector<HTMLElement>(`[data-field="${FIELD_FOR_DOM[field]}"]`);
    const target = root && (root.matches("input,select,textarea") ? root : root.querySelector<HTMLElement>("input,select,textarea,button"));
    if (!target) {
      setNote("That question shows up when you reach its step. Press Next until you see it.");
      return;
    }
    setNote(null);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    target.focus({ preventScroll: true });
  };

  async function fill() {
    const story = `${text} ${interim}`.trim();
    if (!story || busy) return;
    if (listening) stopListening();
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const res = await fetch("/api/claims/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: story }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Something went wrong. You can fill the form yourself.");
        return;
      }
      apply(data as ExtractResult);
    } catch {
      setError("We could not reach the server. You can fill the form yourself.");
    } finally {
      setBusy(false);
    }
  }

  // Fill ONLY fields that are empty right now. "When" starts with the current time, so it counts as empty until the claimant changes it.
  function apply(r: ExtractResult) {
    const v = valuesRef.current;
    const set = setRef.current;
    if (!v || !set) return;
    const out: Applied[] = [];
    const unsure = new Set<string>(r.uncertain);
    const add = (field: ExtractField, value: string) => out.push({ field, label: FIELD_NAME[field], value, check: unsure.has(field) });
    const todo: string[] = [];

    if (!v.what && r.what) { set("what", r.what); add("what", INCIDENT_LABEL[r.what]); }
    else if (!v.what) todo.push(FIELD_NAME.what);

    if (v.when === initialWhen && r.whenISO) { set("when", toLocalInput(new Date(r.whenISO))); add("when", fmtDateTime(r.whenISO)); }
    else if (v.when === initialWhen) todo.push(FIELD_NAME.when);

    if (!v.where.trim() && r.where) { set("where", r.where); add("where", r.where); }
    else if (!v.where.trim()) todo.push(FIELD_NAME.where);

    // With a policy the plate is fixed by it (D-38): the story never overwrites it and never asks for it.
    if (form?.policy) { /* plate comes from the policy */ }
    else if (!v.plate.trim() && r.plate) { set("plate", r.plate.toUpperCase()); add("plate", r.plate.toUpperCase()); }
    else if (!v.plate.trim()) todo.push(FIELD_NAME.plate);

    for (const [f, src] of [["injured", r.injured], ["drivable", r.drivable], ["police", r.police]] as const) {
      if (!v[f] && src) { set(f, src); add(f, yn(src)); }
      else if (!v[f] && f !== "police") todo.push(FIELD_NAME[f]);
    }

    if (!v.description.trim() && r.description) { set("description", r.description); add("description", "filled in from your story"); }

    setApplied(out);
    setMissing(todo);
  }

  const hasStory = `${text}${interim}`.trim().length > 0;
  const live = interim ? `${text} ${interim}` : text;

  return (
    <Card className="space-y-4 border-2 border-sea/40" aria-labelledby="story-title" role="region">
      <div className="space-y-1">
        <h2 id="story-title" className="flex items-center gap-2 text-xl font-bold tracking-tight">
          <Sparkles aria-hidden className="text-sea" size={22} /> Tell us what happened, in your own words
        </h2>
        <p className="text-muted">Speak or type, as if you were telling a friend. We will fill in the form for you to check. You can still change anything.</p>
      </div>

      {supported && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={() => (listening ? stopListening() : startListening())}
            aria-pressed={listening}
            className={cx("min-h-14 px-6 text-lg", listening && "bg-coral hover:bg-coral hover:opacity-90")}
          >
            {listening ? <Square aria-hidden size={22} /> : <Mic aria-hidden size={22} />}
            {listening ? "Stop listening" : "Speak your story"}
          </Button>
          {listening && (
            <span className="flex items-center gap-2 font-medium" role="status">
              <span aria-hidden className="h-3 w-3 rounded-full bg-coral motion-safe:animate-pulse" /> Listening…
            </span>
          )}
        </div>
      )}

      <div className="space-y-1">
        <label htmlFor="story-text" className="block font-medium">{supported ? "Or type it here" : "Type it instead"}</label>
        <textarea
          id="story-text"
          rows={5}
          maxLength={2000}
          value={listening ? live : text}
          readOnly={listening}
          onChange={(e) => setText(e.target.value)}
          placeholder="For example: This morning a lorry hit the back of my car near the roundabout. Nobody was hurt."
          className="w-full rounded-xl border border-line bg-card px-3 py-2 text-lg text-ink placeholder:text-muted focus:outline focus:outline-2 focus:outline-sea"
          aria-describedby="story-privacy"
        />
        <p aria-live="polite" className="sr-only">{listening ? "Listening. Your words appear in the box." : ""}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={fill} disabled={!hasStory || busy} className="min-h-12 px-5 text-lg">
          {busy ? "Reading your story…" : "Fill the form for me"}
        </Button>
        {applied && <span className="text-sm text-muted">Nothing is sent until you press Submit on the form.</span>}
      </div>

      <p id="story-privacy" className="text-sm text-muted">
        {supported ? "Speech is turned into text by your browser's speech service, which may process the audio online. Tenang only receives the text. " : ""}
        An AI helper reads your words only when you press the button above. It suggests answers; it never decides anything about your claim.
      </p>

      <div aria-live="polite" className="space-y-3">
        {error && <p role="alert" className="rounded-xl border-2 border-coral bg-coral/10 p-3 font-medium">{error}</p>}
        {note && <p className="rounded-xl border border-line p-3">{note}</p>}
        {applied && (
          <div className="space-y-2 rounded-xl border border-success/50 bg-success/10 p-3">
            <p className="font-semibold">{applied.length ? "I filled these. Please check them:" : "I did not find anything new to fill in."}</p>
            {applied.length > 0 && (
              <ul className="space-y-2">
                {applied.map((a) => (
                  <li key={a.field} className={cx("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2 py-1", a.check && "border border-amber bg-amber/15")}>
                    <span className="font-medium">{a.label}:</span>
                    <span className="text-ink">{a.value}</span>
                    {a.check && <span className="rounded-full bg-amber/30 px-2 py-0.5 text-xs font-semibold">Please check</span>}
                    <button
                      type="button"
                      onClick={() => focusField(a.field)}
                      className="ml-auto min-h-11 rounded-lg px-3 font-medium text-sea underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
                      aria-label={`Change: ${FIELD_META[a.field].label}`}
                    >
                      Change
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {missing.length > 0 && <p className="text-sm text-muted">Still for you to fill in: {missing.join(", ")}.</p>}
          </div>
        )}
      </div>
    </Card>
  );
}
