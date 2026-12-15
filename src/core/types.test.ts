/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-15
 * Human review: — — (pending)
 */
import { describe, expect, it } from "vitest";
import { buildReportPins, CAR_FIELDS, HOME_FIELDS, REQUIRED_FIELDS, REQUIRED_HOME_FIELDS } from "../genui/plan";
import { t } from "../i18n/en";
import { buildPins } from "./pins";
import { INCIDENT_KINDS, INCIDENT_LABEL, kindsFor, type Claim } from "./types";
import { makeClaim, makeHistory, NOW } from "../genui/testkit";

describe("claim lines (D-29)", () => {
  it("every incident type belongs to at least one line, and only 'other' belongs to both", () => {
    const car = new Set(kindsFor("vehicle"));
    const home = new Set(kindsFor("property"));
    for (const k of INCIDENT_KINDS) expect(car.has(k) || home.has(k)).toBe(true);
    expect([...car].filter((k) => home.has(k))).toEqual(["other"]);
  });

  it("gives every incident type a label", () => {
    for (const k of INCIDENT_KINDS) expect(INCIDENT_LABEL[k].length).toBeGreaterThan(0);
  });

  it("car report pins keep the plate and the tow warning; home report pins drop both", () => {
    const car = buildReportPins("vehicle");
    const home = buildReportPins("property");
    expect(car.requiredFields).toEqual(REQUIRED_FIELDS);
    expect(car.applicableFields).toEqual(CAR_FIELDS);
    expect(car.towWarning).not.toBeNull();
    expect(home.requiredFields).toEqual(REQUIRED_HOME_FIELDS);
    expect(home.applicableFields).toEqual(HOME_FIELDS);
    expect(home.requiredFields).not.toContain("plate");
    expect(home.applicableFields).not.toContain("plate");
    expect(home.applicableFields).not.toContain("drivable");
    expect(home.towWarning).toBeNull();
  });

  it("a home claim has no car deadlines, but keeps the reply deadline when the officer asks", () => {
    const home: Claim = { ...makeClaim("info_requested"), line: "property", what: "break_in", plate: "", address: "No. 12, Jalan Setia" };
    const pins = buildPins(home, makeHistory("info_requested"), NOW);
    expect(pins.deadlines.map((d) => d.key)).toEqual(["reply"]);
    expect(pins.towWarning).toBeNull();
    expect(pins.requiredDocuments).toContain(t("docs.home.photos"));
    expect(pins.requiredDocuments).not.toContain(t("docs.licence"));
  });

  it("a car claim keeps the police and knock-for-knock deadlines and the tow warning", () => {
    const pins = buildPins(makeClaim("in_review"), makeHistory("in_review"), NOW);
    expect(pins.deadlines.map((d) => d.key)).toEqual(["police", "kfk"]);
    expect(pins.towWarning).not.toBeNull();
  });
});
