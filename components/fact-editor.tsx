import type { FormEvent } from "react";
import type { FactRef } from "@/lib/facts";
import { SECONDARY_BUTTON } from "./button-styles";
import { TextField } from "./text-field";

export interface FactActions {
  onSave: (ref: FactRef, value: string) => void;
  onRemove: (ref: FactRef) => void;
}

interface FactEditorProps {
  label: string;
  value: string;
  factRef: FactRef;
  actions: FactActions;
}

export function FactEditor({ label, value, factRef, actions }: FactEditorProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get("value") ?? "").trim();
    if (typed && typed !== value) actions.onSave(factRef, typed);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex flex-wrap items-end gap-2">
      <div className="min-w-48 flex-1">
        <TextField label={label} name="value" defaultValue={value} />
      </div>
      <button type="submit" className={SECONDARY_BUTTON}>Save</button>
      <button type="button" className={SECONDARY_BUTTON} onClick={() => actions.onRemove(factRef)}>Remove</button>
    </form>
  );
}
