import type { FormEvent } from "react";
import type { MedicineText } from "@/lib/edit-note";
import type { Medicine } from "@/lib/note-schema";
import { SECONDARY_BUTTON } from "./button-styles";
import { TextField } from "./text-field";

const FIELDS: [keyof MedicineText, string][] = [
  ["name", "Medicine"],
  ["strength", "Strength"],
  ["form", "Form"],
  ["amount", "Amount each time"],
  ["frequency", "How often"],
  ["timing", "When"],
  ["duration", "For how long"],
  ["asNeeded", "Only when needed for"],
  ["instructions", "Other instructions"],
];

interface MedicineEditorProps {
  medicine: Medicine;
  onSave: (id: string, text: MedicineText) => void;
  onRemove: (id: string) => void;
}

export function MedicineEditor({ medicine, onSave, onRemove }: MedicineEditorProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (field: keyof MedicineText) => String(form.get(field) ?? "");
    onSave(medicine.id, {
      name: read("name"), strength: read("strength"), form: read("form"), amount: read("amount"),
      frequency: read("frequency"), timing: read("timing"), duration: read("duration"),
      asNeeded: read("asNeeded"), instructions: read("instructions"),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(([field, label]) => (
          <TextField key={field} label={label} name={field} defaultValue={medicine[field]?.value ?? ""} />
        ))}
      </div>
      <div className="flex gap-2">
        <button type="submit" className={SECONDARY_BUTTON}>Save</button>
        <button type="button" className={SECONDARY_BUTTON} onClick={() => onRemove(medicine.id)}>Remove medicine</button>
      </div>
    </form>
  );
}
