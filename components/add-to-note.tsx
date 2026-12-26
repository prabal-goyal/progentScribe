import { useState, type FormEvent } from "react";
import type { AddableSection, MedicineText } from "@/lib/edit-note";
import { SECONDARY_BUTTON } from "./button-styles";
import { MedicineForm } from "./medicine-form";
import { TextField } from "./text-field";

export type AddTarget = AddableSection;

const TARGETS: [AddTarget | "medicines", string][] = [
  ["medicines", "Medicine"],
  ["symptoms", "Symptom"],
  ["examination", "Examination"],
  ["diagnoses", "Diagnosis"],
  ["followUp", "Follow-up"],
  ["vitals", "Vitals"],
  ["testsOrdered", "Test to do"],
  ["advice", "Advice"],
  ["allergies", "Allergy"],
  ["currentMedicines", "Already taking"],
  ["history", "History"],
  ["testResults", "Test result"],
  ["urgentAction", "Urgent action"],
];

const PLACEHOLDERS: Record<AddTarget, string> = {
  symptoms: "e.g. Fever for 3 days",
  examination: "e.g. Throat red, chest clear",
  diagnoses: "e.g. Throat infection",
  followUp: "e.g. After 5 days",
  vitals: "e.g. BP 120/80, temp 100 F",
  testsOrdered: "e.g. CBC",
  advice: "e.g. Drink plenty of water",
  allergies: "e.g. Penicillin",
  currentMedicines: "e.g. Metformin 500, twice daily",
  history: "e.g. Diabetes for 5 years",
  testResults: "e.g. HbA1c 8.2",
  urgentAction: "e.g. Admit today",
};

interface AddToNoteProps {
  startsOpen: boolean;
  /** Sections that hold one entry and have it, so it is edited, not added to. */
  filledSections: AddTarget[];
  hasAllergies: boolean;
  onAdd: (target: AddTarget, text: string) => void;
  onAddMedicine: (text: MedicineText) => void;
  onNoAllergies: () => void;
}

export function AddToNote({ startsOpen, filledSections, hasAllergies, onAdd, onAddMedicine, onNoAllergies }: AddToNoteProps) {
  const [target, setTarget] = useState<AddTarget | "medicines" | null>(null);
  const label = TARGETS.find(([key]) => key === target)?.[1];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("text") ?? "").trim();
    if (!target || target === "medicines" || !text) return;
    onAdd(target, text);
    setTarget(null);
  }

  return (
    <details open={startsOpen} className="border-t border-stone-200 py-3">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-pen">+ Add something</summary>
      <div className="mt-2 flex flex-wrap gap-2">
        {TARGETS.filter(([key]) => key === "medicines" || !filledSections.includes(key)).map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-expanded={target === key}
            className={SECONDARY_BUTTON}
            onClick={() => setTarget(target === key ? null : key)}
          >
            {name}
          </button>
        ))}
        {!hasAllergies && (
          <button type="button" className={SECONDARY_BUTTON} onClick={onNoAllergies}>
            Asked: no known allergies
          </button>
        )}
      </div>
      {target === "medicines" && (
        <MedicineForm
          medicine={null}
          submitLabel="Add medicine"
          onSubmit={(text) => {
            onAddMedicine(text);
            setTarget(null);
          }}
        />
      )}
      {target && target !== "medicines" && label && (
        <form key={target} onSubmit={handleSubmit} className="mt-3 flex items-end gap-2">
          <div className="flex-1">
            <TextField label={label} name="text" placeholder={PLACEHOLDERS[target]} autoComplete="off" autoFocus />
          </div>
          <button type="submit" className={SECONDARY_BUTTON}>Add</button>
        </form>
      )}
    </details>
  );
}
