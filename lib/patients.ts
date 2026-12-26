import { z } from "zod";
import type { Note } from "./note-schema";
import { SAMPLES } from "./samples";

export const GENDERS = ["Female", "Male", "Other"] as const;
export const AGE_UNITS = ["years", "months"] as const;

const MAX_AGE = { years: 120, months: 36 };

/** What reception types in, so the doctor never has to. */
export const newPatientSchema = z
  .object({
    name: z.string().trim().min(1, "Enter the patient's name.").max(60, "Use a shorter name."),
    age: z
      .string()
      .trim()
      .regex(/^\d{1,3}$/, "Enter the age as a whole number.")
      .transform(Number),
    ageUnit: z.enum(AGE_UNITS),
    gender: z.enum(GENDERS, { error: "Choose the gender." }),
  })
  .refine(({ age, ageUnit }) => age > 0 && age <= MAX_AGE[ageUnit], {
    path: ["age"],
    message: `Enter 1 to ${MAX_AGE.years} years, or 1 to ${MAX_AGE.months} months.`,
  });

export type NewPatient = z.output<typeof newPatientSchema>;

export interface Patient extends NewPatient {
  token: number;
  isSeen: boolean;
  /** A made-up conversation, so the app can be tried without a microphone. */
  sampleTranscript: string | null;
}

export const TODAYS_PATIENTS: Patient[] = SAMPLES.map(({ patient, transcript }, index) => ({
  ...patient,
  token: index + 1,
  isSeen: false,
  sampleTranscript: transcript,
}));

export function addPatient(patients: Patient[], details: NewPatient): Patient[] {
  const token = Math.max(0, ...patients.map((patient) => patient.token)) + 1;
  return [...patients, { ...details, token, isSeen: false, sampleTranscript: null }];
}

export function markSeen(patients: Patient[], token: number): Patient[] {
  return patients.map((patient) => (patient.token === token ? { ...patient, isSeen: true } : patient));
}

/** The doctor's choice, or else whoever has waited longest. */
export function loadedPatient(patients: Patient[], chosenToken: number | null): Patient | null {
  const waiting = patients.filter((patient) => !patient.isSeen);
  return waiting.find((patient) => patient.token === chosenToken) ?? waiting[0] ?? null;
}

export function ageAndGender({ age, ageUnit, gender }: NewPatient): string {
  return `${age} ${age === 1 ? ageUnit.slice(0, -1) : ageUnit}, ${gender}`;
}

const ADULT_AGE = 18;
/** People round their age, or have had a birthday since they registered. */
const AGE_TOLERANCE = 1;
/** Nobody says a child's age aloud when the visit is written by hand, but reception has it. */
export function withRegisteredAge(note: Note, patient: NewPatient): Note {
  const isChild = inYears(patient.age, patient.ageUnit) < ADULT_AGE;
  if (!isChild || note.careGroups.some(({ group }) => group === "child")) return note;
  const age = `${patient.age} ${patient.ageUnit}`;
  return { ...note, careGroups: [...note.careGroups, { value: age, quote: null, group: "child" }] };
}

const AGE = /\b(\d{1,3})[ -](years?|yrs?|months?)\b(?!.{0,12}pregnan)/i;
const FEMALE = /\b(female|woman|girl|lady)\b/i;
const MALE = /\b(male|man|boy)\b/i;

function inYears(age: number, unit: string): number {
  return unit.toLowerCase().startsWith("month") ? age / 12 : age;
}

/** What was said that doesn't fit the loaded patient. Empty when nothing disagrees. */
export function patientMismatches(note: Note, patient: NewPatient): string[] {
  const listedAge = inYears(patient.age, patient.ageUnit);
  const details = note.patientDetails.flatMap(({ value }) => {
    const age = value.match(AGE);
    const hasOtherAge = age !== null && Math.abs(inYears(Number(age[1]), age[2]) - listedAge) > AGE_TOLERANCE;
    const hasOtherGender =
      (patient.gender === "Male" && FEMALE.test(value)) || (patient.gender === "Female" && MALE.test(value));
    return hasOtherAge || hasOtherGender ? [value] : [];
  });
  const groups = note.careGroups.flatMap(({ group }) => {
    const isWrong =
      (group === "child" && listedAge >= ADULT_AGE) ||
      ((group === "pregnant" || group === "breastfeeding") && patient.gender === "Male");
    return isWrong ? [group] : [];
  });
  return [...new Set([...details, ...groups])];
}
