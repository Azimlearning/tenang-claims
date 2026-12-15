/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
import type { Line } from "../../core/types";
import type { FieldId } from "../../genui/plan";

// Plain labels for the report form. Not legal text (that is pinned in i18n/en.ts); rules and deadlines never appear here.
export const FIELD_META: Record<FieldId, { label: string; question: string; short: string; detailed: string; error: string }> = {
  what: { label: "What happened?", question: "What happened?", short: "Pick the one that fits best.", detailed: "Pick the closest match. You can add the details later in your own words.", error: "Please choose what happened." },
  when: { label: "When did it happen?", question: "When did it happen?", short: "Now is filled in for you.", detailed: "Today's date and time are filled in. Change them if the accident was earlier.", error: "Please say when it happened." },
  where: { label: "Where did it happen?", question: "Where did it happen?", short: "A road, car park or landmark.", detailed: "A road name, a car park or a landmark is enough. Do not worry about being exact.", error: "Please say where it happened." },
  plate: { label: "Your car's number plate", question: "What is your car's number plate?", short: "As printed on the car.", detailed: "Look at the front or back of your car. Use fake plates only in this demo.", error: "Please enter your number plate." },
  address: { label: "The property's address", question: "What is the address of the property?", short: "Where the damage is.", detailed: "The full address of the home where it happened. A street, a block and the area is enough.", error: "Please enter the address." },
  injured: { label: "Was anyone hurt?", question: "Was anyone hurt?", short: "Yes or no.", detailed: "If someone needs help, call emergency services first. This form can wait.", error: "Please answer yes or no." },
  drivable: { label: "Can you drive the car?", question: "Can you still drive the car?", short: "Yes or no.", detailed: "If you are not sure, choose no. It helps us look at your claim sooner.", error: "Please answer yes or no." },
  police: { label: "Police report made?", question: "Have you made a police report?", short: "It is fine if not yet.", detailed: "It is fine if you have not yet. You can tick it later on your claim page.", error: "" },
  description: { label: "What happened, in your words", question: "Tell us what happened", short: "A few sentences.", detailed: "A few sentences in your own words is enough. Who, what and how.", error: "Please describe what happened." },
  estimate: { label: "Repair estimate in RM (optional)", question: "Do you have a repair estimate?", short: "Optional. Amount in RM.", detailed: "Optional. If a workshop gave you an amount, type it in RM. You can leave this empty.", error: "Use an amount like 1450 or 1,450.50." },
  photo: { label: "Photos (optional)", question: "Photos", short: "Optional.", detailed: "Optional.", error: "" },
};

/** Wizard order (spec), per line: what, when, where, plate or address, injured, drivable (car only), police, description, estimate. */
export const WIZARD_ORDER: FieldId[] = ["what", "when", "where", "plate", "injured", "drivable", "police", "description", "estimate"];
export const HOME_WIZARD_ORDER: FieldId[] = ["what", "when", "where", "address", "injured", "police", "description", "estimate"];

export function wizardOrder(line: Line): FieldId[] {
  return line === "property" ? HOME_WIZARD_ORDER : WIZARD_ORDER;
}
