import { z } from "zod";

const stated = z.object({
  value: z.string().describe("Short, plain English value"),
  quote: z
    .string()
    .describe("Exact words copied from the transcript that support the value"),
});

const medicine = z.object({
  name: stated.describe("Medicine name with its suffix, without the strength"),
  nameUncertain: z
    .boolean()
    .describe("True if the name looks misheard, garbled or ambiguous"),
  strength: stated.nullable(),
  form: stated.nullable(),
  amount: stated.nullable().describe("Quantity per dose, such as 1 tablet"),
  frequency: stated.nullable(),
  duration: stated.nullable(),
  timing: stated.nullable().describe("Such as after food or at bedtime"),
  asNeeded: stated.nullable().describe("Set only if to be taken when needed"),
  instructions: stated.nullable(),
});

export const extractedNoteSchema = z.object({
  isConsultation: z.boolean(),
  urgentAction: stated.nullable(),
  patientDetails: z.array(stated),
  careGroups: z.array(
    stated.extend({ group: z.enum(["child", "pregnant", "breastfeeding", "kidney disease"]) }),
  ),
  symptoms: z.array(
    stated.extend({
      status: z.enum(["present", "absent"]),
      duration: stated.nullable(),
    }),
  ),
  history: z.array(stated),
  familyHistory: z.array(stated),
  allergies: z.array(
    stated.extend({
      status: z.enum(["reported", "denied"]),
      person: z.enum(["patient", "other"]),
      disputed: z
        .boolean()
        .describe("True if speakers disagree, or are unsure, about which medicine it was or whether it happened"),
      reaction: stated.nullable(),
    }),
  ),
  currentMedicines: z.array(
    stated.extend({
      identified: z.boolean(),
      details: stated.nullable(),
      action: z.enum(["continue", "stop", "change", "unspecified"]),
    }),
  ),
  vitals: z.array(stated),
  examination: z.array(stated),
  testResults: z.array(stated),
  diagnoses: z.array(
    stated.extend({ certainty: z.enum(["stated", "suspected"]) }),
  ),
  medicines: z.array(medicine),
  testsOrdered: z.array(stated),
  advice: z.array(stated),
  followUp: stated.nullable(),
});

export type ExtractedNote = z.infer<typeof extractedNoteSchema>;

/** A null quote means the doctor entered the value, so there is nothing to prove. */
export interface Evidence {
  value: string;
  quote: string | null;
}

export type MedicineField =
  | "strength"
  | "form"
  | "amount"
  | "frequency"
  | "duration"
  | "timing"
  | "asNeeded"
  | "instructions";

export type Medicine = {
  id: string;
  name: Evidence;
  nameUncertain: boolean;
} & Record<MedicineField, Evidence | null>;

/** Lets the doctor's own entries, which have no quote, sit beside extracted ones. */
type Editable<T> = T extends (infer Item)[]
  ? Editable<Item>[]
  : T extends { quote: string }
    ? { [Key in keyof T]: Key extends "quote" ? string | null : Editable<T[Key]> }
    : T;

export type Note = {
  [Key in keyof Omit<ExtractedNote, "medicines">]: Editable<ExtractedNote[Key]>;
} & { medicines: Medicine[] };

export function toNote(extracted: ExtractedNote): Note {
  return {
    ...extracted,
    // "No" is shown from the status, so "no bleeding" would read as "No no bleeding".
    symptoms: extracted.symptoms.map((item) =>
      item.status === "absent" ? { ...item, value: item.value.replace(/^no (?=\S)/i, "") } : item,
    ),
    medicines: extracted.medicines.map((item, index) => ({
      ...item,
      id: `medicine-${index + 1}`,
    })),
  };
}
