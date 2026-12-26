import { useState, type FormEvent } from "react";
import type { AddableSection } from "@/lib/edit-note";
import { SECONDARY_BUTTON } from "./button-styles";
import { TextField } from "./text-field";

export type AddTarget = AddableSection | "medicines";

const TARGETS: [AddTarget, string][] = [
  ["medicines", "Medicine"],
  ["examination", "Examination"],
  ["diagnoses", "Diagnosis"],
  ["followUp", "Follow-up"],
  ["vitals", "Vitals"],
  ["testsOrdered", "Test to do"],
  ["advice", "Advice"],
  ["allergies", "Allergy"],
];

interface AddToNoteProps {
  hasFollowUp: boolean;
  hasAllergies: boolean;
  onAdd: (target: AddTarget, text: string) => void;
  onNoAllergies: () => void;
}

export function AddToNote({ hasFollowUp, hasAllergies, onAdd, onNoAllergies }: AddToNoteProps) {
  const [target, setTarget] = useState<AddTarget | null>(null);
  const label = TARGETS.find(([key]) => key === target)?.[1];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("text") ?? "").trim();
    if (!target || !text) return;
    onAdd(target, text);
    setTarget(null);
  }

  return (
    <details className="border-t border-stone-200 py-3">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-pen">+ Add something</summary>
      <div className="mt-2 flex flex-wrap gap-2">
        {/* There is only one follow-up, so an existing one is edited, not added to. */}
        {TARGETS.filter(([key]) => key !== "followUp" || !hasFollowUp).map(([key, name]) => (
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
      {target && label && (
        <form key={target} onSubmit={handleSubmit} className="mt-3 flex items-end gap-2">
          <div className="flex-1">
            <TextField label={target === "medicines" ? "Medicine and strength" : label} name="text" autoFocus />
          </div>
          <button type="submit" className={SECONDARY_BUTTON}>Add</button>
        </form>
      )}
    </details>
  );
}
