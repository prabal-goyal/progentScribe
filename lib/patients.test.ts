import { describe, expect, it } from "vitest";
import type { Note } from "./note-schema";
import {
  addPatient, ageAndGender, loadedPatient, markSeen, newPatientSchema, patientMismatches, TODAYS_PATIENTS, withRegisteredAge,
  type NewPatient,
} from "./patients";

const EMPTY: Note = {
  isConsultation: true, urgentAction: null, patientDetails: [], careGroups: [], symptoms: [], history: [],
  familyHistory: [], allergies: [], currentMedicines: [], vitals: [], examination: [],
  testResults: [], diagnoses: [], medicines: [], testsOrdered: [], advice: [], followUp: null,
};
const said = (...values: string[]): Note => ({ ...EMPTY, patientDetails: values.map((value) => ({ value, quote: value })) });
const group = (name: Note["careGroups"][number]["group"]): Note => ({
  ...EMPTY, careGroups: [{ value: name, quote: name, group: name }],
});
const MAN: NewPatient = { name: "Test", age: 52, ageUnit: "years", gender: "Male" };
const WOMAN: NewPatient = { ...MAN, age: 28, gender: "Female" };
const BABY: NewPatient = { ...MAN, age: 7, ageUnit: "months" };

describe("today's list", () => {
  it("loads whoever has waited longest, then the next one", () => {
    expect(loadedPatient(TODAYS_PATIENTS, null)?.token).toBe(1);
    expect(loadedPatient(markSeen(TODAYS_PATIENTS, 1), null)?.token).toBe(2);
  });

  it("loads the doctor's choice, but never someone already seen", () => {
    expect(loadedPatient(TODAYS_PATIENTS, 3)?.token).toBe(3);
    expect(loadedPatient(markSeen(TODAYS_PATIENTS, 3), 3)?.token).toBe(1);
  });

  it("has nobody to load when everyone is seen, until reception adds someone", () => {
    const allSeen = TODAYS_PATIENTS.reduce((list, { token }) => markSeen(list, token), TODAYS_PATIENTS);
    expect(loadedPatient(allSeen, null)).toBeNull();
    expect(loadedPatient(addPatient(allSeen, WOMAN), null)).toMatchObject({ token: 5, isSeen: false });
  });
});

describe("adding a patient", () => {
  const form = { name: " Asha ", age: "7", ageUnit: "months", gender: "Female" };

  it("accepts a baby's age in months", () => {
    expect(ageAndGender(newPatientSchema.parse(form))).toBe("7 months, Female");
  });

  it.each([
    { name: "  " }, { age: "" }, { age: "0" }, { age: "-4" }, { age: "4.5" }, { age: "40" }, { age: "abc" }, { gender: null },
    { age: "121", ageUnit: "years" },
  ])("rejects %o", (change) => {
    expect(newPatientSchema.safeParse({ ...form, ...change }).success).toBe(false);
  });
});

describe("the wrong patient", () => {
  it.each<[string, Note, NewPatient]>([
    ["another age", said("6 years old"), MAN],
    ["another gender", said("Female"), MAN],
    ["a man under a woman's name", said("58-year-old man"), WOMAN],
    ["a child under an adult's name", group("child"), MAN],
    ["a pregnancy under a man's name", group("pregnant"), MAN],
    ["an adult under a baby's name", said("30 years old"), BABY],
  ])("is noticed: %s", (_label, note, patient) => {
    expect(patientMismatches(note, patient)).not.toEqual([]);
  });

  it.each<[string, Note, NewPatient]>([
    ["nothing was said", EMPTY, MAN],
    ["the same person", said("52 years old", "Male"), MAN],
    ["a birthday since registering", said("53 years old"), MAN],
    ["months of pregnancy", said("7 months pregnant", "7th month of pregnancy"), WOMAN],
    ["a baby", group("child"), BABY],
    ["a baby's age", said("7 months old"), BABY],
    ["Female contains the word male", said("Female"), WOMAN],
  ])("is not suspected: %s", (_label, note, patient) => {
    expect(patientMismatches(note, patient)).toEqual([]);
  });
});

describe("the registered age", () => {
  it("marks a child when nobody said the age", () => {
    expect(withRegisteredAge(EMPTY, BABY).careGroups).toEqual([{ value: "7 months", quote: null, group: "child" }]);
  });

  it("leaves adults alone and never marks a child twice", () => {
    expect(withRegisteredAge(EMPTY, MAN)).toBe(EMPTY);
    expect(withRegisteredAge(group("child"), BABY).careGroups).toHaveLength(1);
  });
});
