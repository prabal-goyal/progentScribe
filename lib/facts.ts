import type { Evidence, Note } from "./note-schema";

type ListSection =
  | "patientDetails" | "careGroups" | "symptoms" | "history" | "familyHistory" | "allergies"
  | "currentMedicines" | "vitals" | "examination" | "testResults" | "diagnoses"
  | "testsOrdered" | "advice";

type DetailField = "duration" | "reaction" | "details";

/** Points at one statement in the note that isn't part of a prescribed medicine. */
export type FactRef =
  | { section: "followUp" | "urgentAction" }
  | { section: ListSection; index: number; detail: DetailField | null };

const LIST_SECTIONS: Record<ListSection, { label: string; detail: DetailField | null }> = {
  allergies: { label: "Allergy", detail: "reaction" },
  vitals: { label: "Vitals", detail: null },
  testResults: { label: "Test result", detail: null },
  currentMedicines: { label: "Already taking", detail: "details" },
  diagnoses: { label: "Diagnosis", detail: null },
  examination: { label: "Examination", detail: null },
  symptoms: { label: "Symptom", detail: "duration" },
  testsOrdered: { label: "Test to do", detail: null },
  careGroups: { label: "Patient group", detail: null },
  patientDetails: { label: "Patient", detail: null },
  history: { label: "History", detail: null },
  familyHistory: { label: "Family history", detail: null },
  advice: { label: "Advice", detail: null },
};

export interface Fact {
  ref: FactRef;
  label: string;
  item: Evidence;
}

function detailOf(item: Evidence, detail: DetailField): Evidence | null {
  // The section table guarantees which detail each kind of item carries.
  return (item as Evidence & Partial<Record<DetailField, Evidence | null>>)[detail] ?? null;
}

export function listFacts(note: Note): Fact[] {
  const facts: Fact[] = [];
  if (note.urgentAction) {
    facts.push({ ref: { section: "urgentAction" }, label: "Urgent", item: note.urgentAction });
  }
  for (const section of Object.keys(LIST_SECTIONS) as ListSection[]) {
    const { label, detail } = LIST_SECTIONS[section];
    note[section].forEach((item: Evidence, index: number) => {
      facts.push({ ref: { section, index, detail: null }, label, item });
      const extra = detail && detailOf(item, detail);
      if (extra) {
        facts.push({ ref: { section, index, detail }, label: `${label}, ${item.value}`, item: extra });
      }
    });
  }
  if (note.followUp) {
    facts.push({ ref: { section: "followUp" }, label: "Follow-up", item: note.followUp });
  }
  return facts;
}

export function setFact(note: Note, ref: FactRef, fact: Evidence): Note {
  if (!("index" in ref)) return { ...note, [ref.section]: fact };
  const items = note[ref.section].map((item: Evidence, index: number) => {
    if (index !== ref.index) return item;
    return ref.detail ? { ...item, [ref.detail]: fact } : { ...item, ...fact };
  });
  return { ...note, [ref.section]: items };
}

/** Removes a whole statement, or only its detail. */
export function removeFact(note: Note, ref: FactRef): Note {
  if (!("index" in ref)) return { ...note, [ref.section]: null };
  const items: Evidence[] = note[ref.section];
  const remaining = ref.detail
    ? items.map((item, index) => (index === ref.index ? { ...item, [ref.detail ?? ""]: null } : item))
    : items.filter((_, index) => index !== ref.index);
  return { ...note, [ref.section]: remaining };
}
