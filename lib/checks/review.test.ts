import { describe, expect, it } from "vitest";
import { correctName, settleValue, stopCurrentMedicine } from "../edit-note";
import type { Medicine, Note } from "../note-schema";
import { SAMPLES } from "../samples";
import { evidenceProblem, frequencyProblem } from "./evidence";
import { reviewNote } from "./review";

const TRANSCRIPT = SAMPLES[0].transcript;

function medicine(id: string, name: string, details: Partial<Medicine> = {}): Medicine {
  return {
    id,
    name: { value: name, quote: null },
    nameUncertain: false,
    strength: null,
    form: null,
    amount: null,
    frequency: null,
    duration: null,
    timing: null,
    asNeeded: null,
    instructions: null,
    ...details,
  };
}

function note(details: Partial<Note> = {}): Note {
  return {
    isConsultation: true,
    urgentAction: null,
    patientDetails: [], careGroups: [],
    symptoms: [],
    history: [],
    familyHistory: [],
    allergies: [],
    currentMedicines: [],
    vitals: [],
    examination: [],
    testResults: [],
    diagnoses: [],
    medicines: [],
    testsOrdered: [],
    advice: [],
    followUp: { value: "After 5 days", quote: null },
    ...details,
  };
}

const entered = (value: string) => ({ value, quote: null });
const complete = {
  strength: entered("500"),
  frequency: entered("twice daily"),
  duration: entered("5 days"),
};
const kinds = (draft: Note, transcript = TRANSCRIPT) =>
  reviewNote(draft, transcript).questions.map((question) => question.kind);

type Allergy = Note["allergies"][number];
const penicillin = (details: Partial<Allergy> = {}): Allergy => ({
  value: "Penicillin",
  quote: "penicillin se inko daane ho gaye the",
  status: "reported",
  person: "patient",
  disputed: false,
  reaction: null,
  ...details,
});

describe("Ramesh's visit", () => {
  const draft = note({
    allergies: [penicillin()],
    medicines: [
      medicine("a", "Augmentin", {
        name: { value: "Augmentin", quote: "Augmentin 625" },
        strength: { value: "625", quote: "Augmentin 625" },
      }),
      medicine("b", "Dolo", {
        name: { value: "Dolo", quote: "Dolo 500... nahi, 650" },
        strength: { value: "650", quote: "Dolo 500... nahi, 650" },
      }),
    ],
  });

  it("puts the allergy first, then asks for missing details", () => {
    expect(kinds(draft)).toEqual(["allergy", "missing", "missing"]);
  });

  it("asks only for frequency and duration", () => {
    const question = reviewNote(draft, TRANSCRIPT).questions[1];
    expect(question).toMatchObject({ fields: ["frequency", "duration"] });
  });
});

describe("allergies", () => {
  const medicines = [medicine("a", "Augmentin", { ...complete, strength: entered("625") })];

  it.each([
    ["denied", penicillin({ status: "denied" })],
    ["someone else's", penicillin({ person: "other" })],
  ])("does not warn when the allergy is %s", (_label, allergy) => {
    expect(kinds(note({ allergies: [allergy], medicines }))).toEqual([]);
  });

  it("warns when a known brand has an unlisted suffix", () => {
    const draft = note({ allergies: [penicillin()], medicines: [medicine("a", "Augmentin Duo", complete)] });
    expect(kinds(draft)).toContain("allergy");
  });

  it("asks about every medicine whose contents we don't know, in one question", () => {
    const unlisted = [medicine("a", "Zyntrofex", complete), medicine("b", "Brandnova", complete), medicine("c", "Dolo", complete)];
    const { questions } = reviewNote(note({ allergies: [penicillin()], medicines: unlisted }), TRANSCRIPT);
    expect(questions).toMatchObject([{ kind: "caution", title: "Allergy check needed: Zyntrofex, Brandnova" }]);
  });

  it("stays quiet about unknown contents without a reported allergy", () => {
    const unlisted = [medicine("a", "Zyntrofex", complete)];
    expect(kinds(note({ medicines: unlisted }))).toEqual([]);
    expect(kinds(note({ allergies: [penicillin({ status: "denied" })], medicines: unlisted }))).toEqual([]);
    expect(kinds(note({ allergies: [penicillin({ person: "other" })], medicines: unlisted }))).toEqual([]);
  });

  it("asks once about an unlisted suffix when the base brand already conflicts", () => {
    const draft = note({ allergies: [penicillin()], medicines: [medicine("a", "Augmentin Duo", complete)] });
    expect(kinds(draft)).toEqual(["allergy"]);
  });

  it("confirms each version of a disputed allergy until the doctor settles it", () => {
    const disputed = note({ allergies: [penicillin({ disputed: true })], medicines: [medicine("a", "Dolo", complete)] });
    const { questions } = reviewNote(disputed, TRANSCRIPT);
    expect(questions).toMatchObject([{ kind: "verify", value: "Penicillin" }]);
    if (questions[0].kind !== "verify") throw new Error("Expected a verify question");
    expect(kinds(settleValue(disputed, questions[0].target, "Penicillin"))).toEqual([]);
  });

  it("asks about a disputed allergy outside our list only once", () => {
    const disputed = penicillin({ value: "Yellow tablet", disputed: true });
    expect(kinds(note({ allergies: [disputed], medicines }))).toEqual(["verify"]);
    expect(kinds(note({ allergies: [{ ...disputed, quote: null }], medicines }))).toEqual(["note"]);
  });

  it("says when an allergy can't be checked", () => {
    const draft = note({ allergies: [penicillin({ value: "Unknown injection" })], medicines });
    expect(kinds(draft)).toEqual(["note"]);
  });
});

describe("medicines the patient already takes", () => {
  type Current = Note["currentMedicines"][number];
  const taking = (value: string, action: Current["action"], quote: string | null = null): Current => ({
    value, quote, identified: true, details: null, action,
  });
  const review = (item: Current, transcript = TRANSCRIPT) =>
    reviewNote(note({ allergies: [penicillin()], currentMedicines: [item] }), transcript).questions;

  it.each(["continue", "unspecified"] as const)("warns about an allergy conflict when the action is %s", (action) => {
    expect(review(taking("Augmentin 625", action))).toMatchObject([{ kind: "caution", currentMedicineIndex: 0 }]);
  });

  it("stops asking once the doctor stops it", () => {
    const draft = note({ allergies: [penicillin()], currentMedicines: [taking("Augmentin", "continue")] });
    expect(kinds(stopCurrentMedicine(draft, 0))).toEqual([]);
  });

  it("asks about a continued medicine we don't know, but not one that is safe or stopped", () => {
    expect(review(taking("Newbrand", "continue"))).toMatchObject([{ title: "Allergy check needed: Newbrand" }]);
    expect(review(taking("Metformin", "continue"))).toEqual([]);
    expect(review(taking("Augmentin", "stop"))).toEqual([]);
  });

  it("notices a dropped ending", () => {
    const draft = note({ currentMedicines: [taking("Telma 40", "continue", "Telma H 40")] });
    expect(kinds(draft, "Telma H 40 chalne do")).toEqual(["verify"]);
  });
});

describe("missing details", () => {
  const asked = (name: string, details: Partial<Medicine>) => {
    const item = medicine("a", name, { frequency: entered("twice daily"), duration: entered("5 days"), ...details });
    const [question] = reviewNote(note({ medicines: [item] }), TRANSCRIPT).questions;
    return question?.kind === "missing" ? question.fields : [];
  };

  it.each<[string, string, Partial<Medicine>, string[]]>([
    ["an unlisted syrup with its amount", "Newcof", { form: entered("Syrup"), amount: entered("15 ml") }, []],
    ["an unlisted syrup without its amount", "Newcof", { form: entered("Syrup") }, ["amount"]],
    ["a listed syrup that comes in several strengths", "Calpol", { form: entered("Syrup"), amount: entered("5 ml") }, ["strength"]],
    ["eye drops", "Newflox", { form: entered("Eye drops") }, []],
    ["drops with the ear named in the directions", "Newflox", { form: entered("Drops"), instructions: entered("Only in the right ear") }, []],
    ["drops by mouth for ear pain", "Newpara", { form: entered("Drops"), instructions: entered("For ear pain") }, ["strength"]],
    ["a cream used once and repeated", "Newderm", { form: entered("Cream"), frequency: entered("Single application, repeat after 1 week"), duration: null }, []],
    ["one dose every day", "Newtab", { strength: entered("5"), frequency: entered("One dose daily"), duration: null }, ["duration"]],
    ["drops taken by mouth", "Newpara", { form: entered("Drops") }, ["strength"]],
    ["an inhaler", "Newhaler", { form: entered("Inhaler") }, ["strength", "amount"]],
    ["a fixed vitamin", "Becosules", {}, []],
    ["an unlisted tablet", "Newtab", { form: entered("Tablet") }, ["strength"]],
    ["a single dose", "Newtab", { strength: entered("400"), frequency: entered("Single dose, repeat after 2 weeks"), duration: null }, []],
    ["an ordinary dose with no length", "Newtab", { strength: entered("400"), duration: null }, ["duration"]],
  ])("for %s", (_label, name, details, expected) => {
    expect(asked(name, details)).toEqual(expected);
  });
});

describe("recorded visits", () => {
  const draft = note({
    allergies: [penicillin()],
    medicines: [medicine("a", "Dolo", { ...complete, name: { value: "Dolo", quote: "Dolo" } })],
  });

  it("always confirms a heard allergy", () => {
    const { questions } = reviewNote(draft, TRANSCRIPT, []);
    expect(questions).toMatchObject([{ kind: "verify", value: "Penicillin" }]);
    if (questions[0].kind !== "verify") throw new Error("Expected a verify question");
    const settled = settleValue(draft, questions[0].target, "Penicillin");
    expect(reviewNote(settled, TRANSCRIPT, []).questions).toEqual([]);
  });

  it("confirms a medicine that was heard unclearly", () => {
    const { questions } = reviewNote(draft, TRANSCRIPT, ["dolo"]);
    expect(questions.map((question) => question.kind)).toEqual(["verify", "name"]);
  });

  it("confirms a clearly heard medicine that is not in our list", () => {
    const spoken = "Zyntrofex likh raha hoon";
    const unlisted = note({
      medicines: [medicine("a", "Zyntrofex", { ...complete, name: { value: "Zyntrofex", quote: "Zyntrofex" } })],
    });
    expect(reviewNote(unlisted, spoken, []).questions).toMatchObject([{ kind: "name", medicineId: "a" }]);
    expect(kinds(unlisted, spoken)).toEqual([]);
  });

  it("suggests listed medicines for a misheard name, and keeps the dose when one is chosen", () => {
    const spoken = "Vicoril likh raha hoon";
    const misheard = note({
      medicines: [medicine("a", "Vicoril", { ...complete, name: { value: "Vicoril", quote: "Vicoril" } })],
    });
    const [question] = reviewNote(misheard, spoken, []).questions;
    if (question.kind !== "name") throw new Error("Expected a name question");
    expect(question.title).toContain("Vicoril");
    expect(question.suggestions).toEqual(["Wikoryl"]);
    const corrected = correctName(misheard, "a", question.suggestions[0]);
    expect(corrected.medicines[0].frequency).toEqual(misheard.medicines[0].frequency);
    expect(reviewNote(corrected, spoken, []).questions).toEqual([]);
  });

  it("suggests listed medicines for a misheard one that is being stopped", () => {
    const stopped = note({
      currentMedicines: [{ value: "Vicoril", quote: "Vicoril", identified: true, details: null, action: "stop" }],
    });
    expect(reviewNote(stopped, "Vicoril band kar dijiye", []).questions).toMatchObject([{ suggestions: ["Wikoryl"] }]);
  });

  it("confirms an unlisted medicine that is being stopped, until it is settled", () => {
    const spoken = "Losacar band kar dijiye";
    const stopped = note({
      currentMedicines: [
        { value: "Losacar", quote: "Losacar", identified: true, details: null, action: "stop" },
      ],
    });
    const [question] = reviewNote(stopped, spoken, []).questions;
    if (question.kind !== "verify") throw new Error("Expected a verify question");
    const settled = settleValue(stopped, question.target, "Losar");
    expect(settled.currentMedicines[0]).toMatchObject({ value: "Losar", action: "stop" });
    expect(reviewNote(settled, spoken, []).questions).toEqual([]);
  });

  it("asks neither for typed text", () => {
    expect(kinds(draft)).toEqual([]);
  });
});

describe("gaps", () => {
  it("asks nothing when everything is stated", () => {
    expect(kinds(note({ medicines: [medicine("a", "Dolo", complete)] }))).toEqual([]);
  });

  it.each([
    ["In the morning", []],
    ["After food", ["missing"]],
  ])("reads how often from the timing %s", (timing, expected) => {
    const draft = note({
      medicines: [medicine("a", "Dolo", { ...complete, frequency: null, timing: entered(timing) })],
    });
    expect(kinds(draft)).toEqual(expected);
  });

  it("asks nothing more about a single dose given now", () => {
    const draft = note({
      medicines: [medicine("a", "Dolo", { strength: entered("650"), timing: entered("Immediately") })],
    });
    expect(kinds(draft)).toEqual([]);
  });

  it("does not ask for the strength of a cream", () => {
    const draft = note({
      medicines: [medicine("a", "Clotrimazole", { ...complete, strength: null, form: entered("Cream") })],
    });
    expect(kinds(draft)).toEqual([]);
  });

  it("asks only for the daily limit of an as-needed medicine", () => {
    const draft = note({
      medicines: [medicine("a", "Dolo", { strength: entered("650"), asNeeded: entered("for fever") })],
    });
    expect(reviewNote(draft, TRANSCRIPT).questions).toMatchObject([
      { kind: "missing", fields: ["frequency"], isAsNeeded: true, detail: "Not stated: daily limit." },
    ]);
  });

  it("asks which unnamed medicine to stop", () => {
    const draft = note({
      currentMedicines: [
        { ...entered("Old BP tablet"), identified: false, details: null, action: "stop" },
      ],
    });
    expect(kinds(draft)).toEqual(["note"]);
  });

  it("notices a missed medicine in Hindi script", () => {
    const { mentions } = reviewNote(note(), "ऑगमेंटिन 625 लिख रहा हूँ");
    expect(mentions).toContain('"augmentin" was mentioned but is not in the draft');
  });

  it("mentions a listed medicine that the draft missed", () => {
    expect(reviewNote(note(), TRANSCRIPT).mentions).toContain('"augmentin" was mentioned but is not in the draft');
  });
});

describe("patients whose doses we can't check", () => {
  const careGroups: Note["careGroups"] = [{ ...entered("5 months pregnant"), group: "pregnant" }];

  it("warns when a medicine is prescribed", () => {
    expect(kinds(note({ careGroups, medicines: [medicine("a", "Dolo", complete)] }))).toEqual(["caution"]);
  });

  it("stays quiet when there is no medicine", () => {
    expect(kinds(note({ careGroups }))).toEqual([]);
  });
});

describe("safety", () => {
  it("flags an unusual strength", () => {
    const draft = note({ medicines: [medicine("a", "Dolo", { ...complete, strength: entered("6500") })] });
    expect(kinds(draft)).toEqual(["strength"]);
  });

  it("flags the same ingredient twice", () => {
    const draft = note({ medicines: [medicine("a", "Dolo", complete), medicine("b", "Sinarest", complete)] });
    expect(kinds(draft)).toEqual(["duplicate"]);
  });

  it("does not flag the old dose as a duplicate when it is being changed", () => {
    const old = { ...entered("Metformin"), identified: true, details: null, action: "change" } as const;
    const draft = note({ currentMedicines: [old], medicines: [medicine("a", "Metformin", complete)] });
    expect(kinds(draft)).toEqual([]);
  });

  it("marks a wrong BP reading, but doesn't interrupt for it", () => {
    const transcript = "BP 146 by 92 hai.";
    const reading = { value: "BP 146/96", quote: "BP 146 by 92" };
    expect(kinds(note({ vitals: [reading] }), transcript)).toEqual([]);
    expect(evidenceProblem(reading, transcript)).not.toBeNull();
  });

  it.each<[string, Partial<Medicine>]>([
    ["strength", { strength: { value: "500", quote: "Newtab 250" } }],
    ["amount", { amount: { value: "10 ml", quote: "5 ml" } }],
    ["how often", { frequency: { value: "Twice daily", quote: "roz ek baar" } }],
    ["a daily dose we can't confirm", { frequency: { value: "Once daily", quote: "jaise bataya" } }],
    ["length", { duration: { value: "10 days", quote: "paanch din" } }],
    ["a step in a changing dose", { instructions: { value: "Then 20 for 5 days", quote: "phir 10 paanch din" } }],
  ])("still asks about a wrong %s", (_label, details) => {
    const transcript = "Newtab 250, 5 ml, roz ek baar, jaise bataya, paanch din, phir 10 paanch din";
    expect(kinds(note({ medicines: [medicine("a", "Newtab", { ...complete, ...details })] }), transcript)).toEqual(["verify"]);
  });

  it("still asks about an allergy or a stopped medicine that was never said", () => {
    const stopped = { value: "Atenolol", quote: "Atenolol band", identified: true, details: null, action: "stop" } as const;
    const draft = note({ allergies: [penicillin({ quote: "sulfa se" })], currentMedicines: [stopped] });
    expect(kinds(draft, "theek hai")).toEqual(["verify", "verify"]);
  });

  it("marks a schedule it can't count instead of asking", () => {
    const quote = "ek goli bus se pehle, Friday ko";
    const frequency = { value: "1 dose before each journey", quote };
    expect(kinds(note({ medicines: [medicine("a", "Newtab", { ...complete, frequency })] }), quote)).toEqual([]);
    expect(frequencyProblem(frequency, quote)).not.toBeNull();
  });

  it("flags a quote that was never said", () => {
    const invented = { value: "5 days", quote: "paanch din" };
    const draft = note({ medicines: [medicine("a", "Dolo", { ...complete, duration: invented })] });
    expect(kinds(draft)).toEqual(["verify"]);
  });
});

describe("the next visit", () => {
  const unplanned = (details: Partial<Note>) => kinds(note({ followUp: null, ...details }));
  const treated = [medicine("a", "Dolo", { ...complete, strength: entered("650") })];

  it("is asked about last when nobody mentioned it", () => {
    expect(unplanned({ medicines: treated })).toEqual(["followUp"]);
    expect(unplanned({ testsOrdered: [entered("CBC")] })).toEqual(["followUp"]);
    expect(unplanned({ medicines: [medicine("a", "Dolo")] })).toEqual(["missing", "followUp"]);
  });

  it("is not asked about when stated, in an emergency, or when nothing was ordered", () => {
    expect(kinds(note({ medicines: treated }))).toEqual([]);
    expect(unplanned({ medicines: treated, urgentAction: entered("Admit now") })).toEqual([]);
    expect(unplanned({})).toEqual([]);
  });

  it("is settled by the doctor's answer", () => {
    const answered = settleValue(note({ followUp: null, medicines: treated }), { type: "fact", ref: { section: "followUp" } }, "After 1 week");
    expect(answered.followUp).toEqual(entered("After 1 week"));
    expect(kinds(answered)).toEqual([]);
  });
});
