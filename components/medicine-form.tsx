import { useId, type FormEvent, type ReactNode } from "react";
import type { MedicineText } from "@/lib/edit-note";
import type { Medicine } from "@/lib/note-schema";
import { SECONDARY_BUTTON } from "./button-styles";
import { TextField } from "./text-field";

interface Field {
  name: keyof MedicineText;
  label: string;
  /** Shows the format. The same for every medicine, so it never suggests a dose. */
  placeholder: string;
  /** Offered while typing. They are wordings, the same for every medicine, never a suggested dose. */
  wordings?: string[];
}

const FIELDS: Field[] = [
  { name: "name", label: "Medicine", placeholder: "e.g. Paracetamol" },
  { name: "strength", label: "Strength", placeholder: "e.g. 500 mg" },
  { name: "form", label: "Form", placeholder: "e.g. Tablet", wordings: ["Tablet", "Capsule", "Syrup", "Drops", "Cream", "Inhaler", "Injection"] },
  { name: "amount", label: "Amount each time", placeholder: "e.g. 1 tablet or 5 ml" },
  {
    name: "frequency",
    label: "How often",
    placeholder: "e.g. 1-0-1, BD or twice daily",
    wordings: ["Once daily", "Twice daily", "3 times daily", "4 times daily", "Every morning", "At bedtime", "Once a week"],
  },
  {
    name: "timing",
    label: "When",
    placeholder: "e.g. After food",
    wordings: ["Before food", "After food", "With food", "On an empty stomach"],
  },
  { name: "duration", label: "For how long", placeholder: "e.g. 5 days" },
  { name: "asNeeded", label: "Only when needed for", placeholder: "e.g. For fever" },
  { name: "instructions", label: "Other instructions", placeholder: "e.g. Finish the full course" },
];

interface MedicineFormProps {
  /** Null when a new one is being written. */
  medicine: Medicine | null;
  submitLabel: string;
  onSubmit: (text: MedicineText) => void;
  children?: ReactNode;
}

export function MedicineForm({ medicine, submitLabel, onSubmit, children }: MedicineFormProps) {
  const formId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (field: keyof MedicineText) => String(form.get(field) ?? "");
    onSubmit({
      name: read("name"), strength: read("strength"), form: read("form"), amount: read("amount"),
      frequency: read("frequency"), timing: read("timing"), duration: read("duration"),
      asNeeded: read("asNeeded"), instructions: read("instructions"),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map(({ name, label, placeholder, wordings }) => (
          <div key={name}>
            <TextField
              label={label}
              name={name}
              placeholder={placeholder}
              defaultValue={medicine?.[name]?.value ?? ""}
              list={wordings && `${formId}-${name}`}
              autoComplete="off"
              autoFocus={medicine === null && name === "name"}
              required={name === "name"}
              pattern={name === "name" ? ".*\\S.*" : undefined}
            />
            {wordings && (
              <datalist id={`${formId}-${name}`}>
                {wordings.map((wording) => <option key={wording} value={wording} />)}
              </datalist>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="submit" className={SECONDARY_BUTTON}>{submitLabel}</button>
        {children}
      </div>
    </form>
  );
}
