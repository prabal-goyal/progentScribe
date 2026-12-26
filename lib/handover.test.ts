import { describe, expect, it } from "vitest";
import { addFact, addMedicine, editMedicine, EMPTY_NOTE as EMPTY, enteredByDoctor, recordNoAllergies, type MedicineText } from "./edit-note";
import { removeFact } from "./facts";
import { DEMO_CLINIC, hasDemoSignature } from "./clinic-details";
import type { Medicine, Note } from "./note-schema";
import { patientSheet } from "./patient-sheet";
import { prescriptionText, type VisitDetails } from "./prescription";
import { reviewNote } from "./checks/review";

const VISIT: VisitDetails = {
  clinicName: "", clinicAddress: "", doctorName: "", qualification: "", registrationNumber: "",
  patientName: "", patientAge: "", date: "1 Jan 2027",
};

/** The next visit is settled, so only the medicines can raise questions. */
const PLANNED = addFact(EMPTY, "followUp", "After 5 days");

const BLANK_TEXT: MedicineText = {
  name: "", strength: "", form: "", amount: "", frequency: "", duration: "", timing: "", asNeeded: "", instructions: "",
};

function medicine(name: string, details: Partial<Record<keyof Omit<Medicine, "id" | "name" | "nameUncertain">, string>>): Medicine {
  const field = (key: keyof typeof details) => (details[key] ? enteredByDoctor(details[key]) : null);
  return {
    id: name, name: enteredByDoctor(name), nameUncertain: false, strength: field("strength"), form: field("form"),
    amount: field("amount"), frequency: field("frequency"), duration: field("duration"), timing: field("timing"),
    asNeeded: field("asNeeded"), instructions: field("instructions"),
  };
}

const digits = (text: string) => (text.match(/\d+(?:\.\d+)?/g) ?? []).sort();

describe("the three outputs", () => {
  it.each([
    medicine("Telma", { strength: "40", frequency: "1 times a day", timing: "30 minutes before breakfast", duration: "3 months" }),
    medicine("Brufen", { strength: "400", frequency: "Up to 3 times a day", asNeeded: "For pain" }),
    medicine("Unlisted syrup", { strength: "7.5 mg", amount: "10 ml", frequency: "2-3 times a day", duration: "5 days" }),
    medicine("Zifi", { strength: "200", frequency: "Every 12 hours", instructions: "Finish all 10 tablets" }),
  ])("carry the same numbers for $id", (item) => {
    const note = { ...EMPTY, medicines: [item] };
    const lines = prescriptionText(note, VISIT).split("\n");
    const start = lines.indexOf("Medicines:") + 1;
    const expected = digits(lines.slice(start).join(" ").replace(/^1\. /, ""));
    for (const language of ["hi", "en"] as const) {
      const [printed] = patientSheet(note, language).medicines;
      expect(digits([printed.name, ...printed.lines].join(" "))).toEqual(expected);
    }
  });

  it("show what was not stated instead of hiding it", () => {
    const note = { ...EMPTY, medicines: [medicine("Dolo", { strength: "650" })] };
    expect(prescriptionText(note, VISIT)).toContain("Not stated: frequency, duration");
    expect(prescriptionText(note, VISIT)).toContain("Allergies: Not asked");
    expect(patientSheet(note, "hi").medicines[0].lines).toEqual([
      "कब लेनी है: डॉक्टर से पूछ लें",
      "कितने दिन: डॉक्टर से पूछ लें",
    ]);
  });

  it("name the contents of a listed brand", () => {
    const note = { ...EMPTY, medicines: [medicine("Pan", { strength: "40" }), medicine("Paracetamol", {})] };
    expect(prescriptionText(note, VISIT)).toContain("1. Pan 40 (pantoprazole)");
    expect(prescriptionText(note, VISIT)).toMatch(/2\. Paracetamol\n/);
  });
});

it("signs only for the made-up doctor, never for a real name", () => {
  expect(hasDemoSignature(DEMO_CLINIC.doctorName)).toBe(true);
  expect(hasDemoSignature("Dr. Someone Else")).toBe(false);
  expect(hasDemoSignature("")).toBe(false);
  expect(DEMO_CLINIC.registrationNumber).toContain("DEMO");
});

describe("the patient sheet", () => {
  it("uses the doctor's spoken words for advice, but the checked value for numbers", () => {
    const note: Note = {
      ...EMPTY,
      advice: [
        { value: "Avoid oily food", quote: "tala hua mat khaiye" },
        { value: "Walk 30 minutes", quote: "bees nahi, tees minute chaliye" },
      ],
    };
    expect(patientSheet(note, "hi").advice).toEqual(["tala hua mat khaiye", "Walk 30 minutes"]);
    expect(patientSheet(note, "en").advice).toEqual(["Avoid oily food", "Walk 30 minutes"]);
  });

  const doseLines = (frequency: string, language: "hi" | "en" = "hi") =>
    patientSheet({ ...EMPTY, medicines: [medicine("X", { strength: "5", frequency, duration: "1 month" })] }, language)
      .medicines[0].lines;

  it.each(["Once weekly", "Every Friday", "Twice a week", "Every other day", "Once every two weeks", "Once a month", "Weekly, before the clinic visit"])(
    "warns first that %s is not a daily medicine",
    (frequency) => {
      expect(doseLines(frequency)[0]).toBe("यह दवा रोज़ नहीं लेनी है");
      expect(doseLines(frequency, "en")[0]).toBe("Do NOT take this every day");
    },
  );

  it("says a bare amount is for one time", () => {
    const { lines } = patientSheet({ ...EMPTY, medicines: [medicine("X", { amount: "1", frequency: "Once daily" })] }, "hi").medicines[0];
    expect(lines.slice(0, 2)).toEqual(["एक बार में 1", "दिन में 1 बार"]);
  });

  it("does not say it about a daily medicine", () => {
    expect(doseLines("Twice daily")).toEqual(["दिन में 2 बार", "1 महीने तक"]);
  });

  it("tells a Hindi reader to ask when the timing could not be translated", () => {
    expect(doseLines("Daily except Sunday")).toContain("कैसे लेनी है: डॉक्टर से समझ लें");
    expect(doseLines("Daily except Sunday", "en")).toEqual([
      "Do NOT take this every day", "Daily except Sunday", "for 1 month",
    ]);
  });

  it.each(["ghar pe kaun dega? main dunga", "Main naap ke dunga. Haan aap hi dena."])(
    "prints the checked instruction instead of a conversation: %s",
    (quote) => {
      const syrup = { ...medicine("X", {}), instructions: { value: "Son to give the dose", quote } };
      const { lines } = patientSheet({ ...EMPTY, medicines: [syrup] }, "hi").medicines[0];
      expect(lines).toContain("Son to give the dose");
      expect(lines).toContain("कैसे लेनी है: डॉक्टर से समझ लें");
    },
  );

  it("tells the patient which old medicine to stop", () => {
    const old = { ...enteredByDoctor("Atenolol"), identified: true, details: null, action: "stop" } as const;
    expect(patientSheet({ ...EMPTY, currentMedicines: [old] }, "hi").changes).toEqual(["Atenolol: बंद करें"]);
  });

  it("leaves out history and diagnosis", () => {
    const note: Note = {
      ...EMPTY,
      history: [enteredByDoctor("Private history")],
      diagnoses: [{ ...enteredByDoctor("Private diagnosis"), certainty: "stated" }],
    };
    expect(JSON.stringify(patientSheet(note, "en"))).not.toContain("Private");
  });
});

describe("editing the draft", () => {
  const heard = { ...medicine("Dolo", { frequency: "twice daily" }), strength: { value: "650", quote: "Dolo 650" } };
  const note = { ...EMPTY, medicines: [heard] };
  const text = {
    name: "Dolo", strength: "650", form: "", amount: "", frequency: "", duration: "3 days",
    timing: "", asNeeded: "", instructions: "",
  };

  it("keeps the proof of unchanged fields and clears emptied ones", () => {
    expect(editMedicine(note, "Dolo", text).medicines[0]).toMatchObject({
      strength: { quote: "Dolo 650" }, frequency: null, duration: { value: "3 days", quote: null },
    });
  });

  it("checks an added medicine against an added allergy", () => {
    const edited = addMedicine(addFact(EMPTY, "allergies", "Penicillin"), "new", { ...BLANK_TEXT, name: "Augmentin 625" });
    expect(edited.medicines[0]).toMatchObject({ name: { value: "Augmentin" }, strength: { value: "625" } });
    expect(reviewNote(edited, "").questions[0].kind).toBe("allergy");
  });

  it("keeps every detail typed for a new medicine", () => {
    const typed = { ...BLANK_TEXT, name: "Azithral", strength: "500 mg", frequency: "OD", duration: "3 days" };
    const edited = addMedicine(PLANNED, "new", typed);
    expect(edited.medicines[0]).toMatchObject({
      name: { value: "Azithral" }, strength: { value: "500 mg" }, frequency: { value: "OD" }, duration: { value: "3 days" },
    });
    expect(reviewNote(edited, "").questions).toEqual([]);
  });

  it("has a Hindi sentence for every format shown as an example", () => {
    const examples = {
      ...BLANK_TEXT, name: "Paracetamol", strength: "500 mg", amount: "1 tablet", frequency: "1-0-1",
      timing: "After food", duration: "5 days", asNeeded: "For fever",
    };
    expect(patientSheet(addMedicine(PLANNED, "new", examples), "hi").untranslated).toEqual([]);
  });

  it("tells a reason for a medicine apart from a condition for taking it", () => {
    const hindi = (details: Partial<MedicineText>) =>
      patientSheet(addMedicine(PLANNED, "new", { ...BLANK_TEXT, name: "Pan 40", frequency: "OD", ...details }), "hi").medicines[0].lines;
    expect(hindi({ instructions: "For acidity" })).toContain("एसिडिटी के लिए");
    expect(hindi({ asNeeded: "For acidity" })).toContain("सिर्फ़ एसिडिटी होने पर");
    expect(hindi({ asNeeded: "acidity" })).toContain("सिर्फ़ एसिडिटी होने पर");
  });

  it("asks for a daily limit when SOS is typed under how often", () => {
    const edited = addMedicine(PLANNED, "new", { ...BLANK_TEXT, name: "Dolo 650", frequency: "SOS" });
    expect(edited.medicines[0]).toMatchObject({ frequency: null, asNeeded: { value: "Only when needed" } });
    expect(reviewNote(edited, "").questions).toMatchObject([{ kind: "missing", fields: ["frequency"], isAsNeeded: true }]);
  });

  it("checks an allergy against a medicine typed as already taken", () => {
    const edited = addFact(addFact(EMPTY, "allergies", "Penicillin"), "currentMedicines", "Augmentin");
    expect(reviewNote(edited, "").questions[0]).toMatchObject({ kind: "caution", currentMedicineIndex: 0 });
  });

  it("records that there are no known allergies", () => {
    expect(prescriptionText(recordNoAllergies(EMPTY), VISIT)).toContain("Allergies: Denied: any known allergy");
  });

  it("removes one statement and leaves the others", () => {
    const two = addFact(addFact(EMPTY, "advice", "Rest"), "advice", "Drink water");
    const ref = { section: "advice", index: 0, detail: null } as const;
    expect(removeFact(two, ref).advice.map((item) => item.value)).toEqual(["Drink water"]);
  });
});
