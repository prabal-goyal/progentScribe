import type { VerifyTarget } from "./checks/review";
import { setFact } from "./facts";
import type { Evidence, Medicine, MedicineField, Note } from "./note-schema";

export type MedicineChanges = Partial<Omit<Medicine, "id">>;

export function enteredByDoctor(value: string): Evidence {
  return { value, quote: null };
}

export function updateMedicine(note: Note, id: string, changes: MedicineChanges): Note {
  return {
    ...note,
    medicines: note.medicines.map((item) => (item.id === id ? { ...item, ...changes } : item)),
  };
}

/** The doctor has confirmed or corrected a value, so it no longer needs proof. */
export function settleValue(note: Note, target: VerifyTarget, value: string): Note {
  const settled = enteredByDoctor(value);
  return target.type === "fact"
    ? setFact(note, target.ref, settled)
    : updateMedicine(note, target.medicineId, { [target.field]: settled });
}

export function confirmName(note: Note, id: string): Note {
  const medicine = note.medicines.find((item) => item.id === id);
  if (!medicine) return note;
  return updateMedicine(note, id, {
    name: enteredByDoctor(medicine.name.value),
    nameUncertain: false,
  });
}

export function stopCurrentMedicine(note: Note, index: number): Note {
  return {
    ...note,
    currentMedicines: note.currentMedicines.map((item, position) =>
      position === index ? { ...item, action: "stop" } : item,
    ),
  };
}

export function removeMedicine(note: Note, id: string): Note {
  return { ...note, medicines: note.medicines.filter((item) => item.id !== id) };
}

const NAME_WITH_STRENGTH = /^(.*\S)\s+(\d+(?:\.\d+)?\s*(?:mg|mcg|g|gm|ml|iu)?)$/i;

/** Doctors write "Name 20" together, so the strength must not stay in the name. */
function splitStrength(text: string): { name: Evidence; strength: Evidence | null } {
  const match = text.trim().match(NAME_WITH_STRENGTH);
  return match
    ? { name: enteredByDoctor(match[1]), strength: enteredByDoctor(match[2]) }
    : { name: enteredByDoctor(text.trim()), strength: null };
}

/** Same medicine, misheard name. What was said about its dose still applies. */
export function correctName(note: Note, id: string, text: string): Note {
  const { name, strength } = splitStrength(text);
  return updateMedicine(note, id, { name, nameUncertain: false, ...(strength && { strength }) });
}

/** The old dose belongs to the old medicine, so every detail is asked again. */
export function replaceMedicine(note: Note, id: string, text: string): Note {
  const { name, strength } = splitStrength(text);
  return updateMedicine(note, id, {
    name,
    nameUncertain: false,
    strength,
    form: null,
    amount: null,
    frequency: null,
    duration: null,
    timing: null,
    asNeeded: null,
    instructions: null,
  });
}

export type MedicineText = Record<"name" | MedicineField, string>;

/** Unchanged fields keep their proof. An emptied field becomes "not stated" again. */
export function editMedicine(note: Note, id: string, text: MedicineText): Note {
  const medicine = note.medicines.find((item) => item.id === id);
  if (!medicine) return note;
  const { name: typedName, ...fields } = text;
  const name = typedName.trim();
  const renamed = name && name !== medicine.name.value ? correctName(note, id, name) : note;
  const changes: MedicineChanges = {};
  for (const field of Object.keys(fields) as MedicineField[]) {
    const value = fields[field].trim();
    if (value !== (medicine[field]?.value ?? "")) changes[field] = value ? enteredByDoctor(value) : null;
  }
  return updateMedicine(renamed, id, changes);
}

export function addMedicine(note: Note, id: string, text: string): Note {
  const blank: Medicine = {
    id, name: enteredByDoctor(text), nameUncertain: false, strength: null, form: null, amount: null,
    frequency: null, duration: null, timing: null, asNeeded: null, instructions: null,
  };
  return replaceMedicine({ ...note, medicines: [...note.medicines, blank] }, id, text);
}

export type AddableSection =
  | "allergies" | "vitals" | "examination" | "diagnoses" | "testsOrdered" | "advice" | "followUp";

export function addFact(note: Note, section: AddableSection, text: string): Note {
  const entry = enteredByDoctor(text);
  switch (section) {
    case "followUp":
      return { ...note, followUp: entry };
    case "allergies":
      return {
        ...note,
        allergies: [...note.allergies, { ...entry, status: "reported", person: "patient", disputed: false, reaction: null }],
      };
    case "diagnoses":
      return { ...note, diagnoses: [...note.diagnoses, { ...entry, certainty: "stated" }] };
    default:
      return { ...note, [section]: [...note[section], entry] };
  }
}

export function recordNoAllergies(note: Note): Note {
  return {
    ...note,
    allergies: [{ ...enteredByDoctor("any known allergy"), status: "denied", person: "patient", disputed: false, reaction: null }],
  };
}
