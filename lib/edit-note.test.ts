import { expect, it } from "vitest";
import { correctName, enteredByDoctor, replaceMedicine } from "./edit-note";
import type { Note } from "./note-schema";

const medicine = {
  id: "a", name: enteredByDoctor("Augmentin"), nameUncertain: true,
  strength: enteredByDoctor("625"), form: null, amount: null,
  frequency: enteredByDoctor("twice daily"), duration: enteredByDoctor("5 days"),
  timing: null, asNeeded: null, instructions: null,
};
const note: Note = {
  isConsultation: true, urgentAction: null, patientDetails: [], careGroups: [], symptoms: [], history: [],
  familyHistory: [], allergies: [], currentMedicines: [], vitals: [], examination: [],
  testResults: [], diagnoses: [], medicines: [medicine], testsOrdered: [], advice: [], followUp: null,
};

it("never carries the old dose over to a replacement medicine", () => {
  expect(replaceMedicine(note, "a", "Azithral").medicines[0]).toMatchObject({
    name: { value: "Azithral" }, nameUncertain: false, strength: null, frequency: null, duration: null,
  });
});

it("moves a typed strength out of the name", () => {
  expect(replaceMedicine(note, "a", "Azithral 500 mg").medicines[0]).toMatchObject({
    name: { value: "Azithral" }, strength: { value: "500 mg" }, frequency: null,
  });
  expect(replaceMedicine(note, "a", "Vitamin B12").medicines[0]).toMatchObject({
    name: { value: "Vitamin B12" }, strength: null,
  });
});

it("keeps the dose when only the name was misheard", () => {
  expect(correctName(note, "a", "Azithral").medicines[0]).toMatchObject({
    name: { value: "Azithral" }, nameUncertain: false,
    strength: { value: "625" }, frequency: { value: "twice daily" }, duration: { value: "5 days" },
  });
  expect(correctName(note, "a", "Azithral 500").medicines[0].strength?.value).toBe("500");
});
