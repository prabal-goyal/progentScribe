import { useId, useState, type FormEvent } from "react";
import { SECONDARY_BUTTON } from "./button-styles";

interface ChoiceInputProps {
  label: string;
  choices: string[];
  placeholder: string;
  onAnswer: (answer: string) => void;
}

/** Quick answers with nothing pre-selected, so a choice never looks like advice. */
export function ChoiceInput({ label, choices, placeholder, onAnswer }: ChoiceInputProps) {
  const [other, setOther] = useState("");
  const inputId = useId();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (other.trim()) onAnswer(other.trim());
  }

  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <button
            key={choice}
            type="button"
            onClick={() => onAnswer(choice)}
            className={SECONDARY_BUTTON}
          >
            {choice}
          </button>
        ))}
        <form onSubmit={handleSubmit} className="flex">
          <label htmlFor={inputId} className="sr-only">
            {label} Other answer
          </label>
          <input
            id={inputId}
            value={other}
            onChange={(event) => setOther(event.target.value)}
            placeholder={placeholder}
            className="min-h-11 w-44 rounded-l-md border border-stone-400 bg-white px-3 text-base placeholder:text-stone-500 sm:text-sm"
          />
          <button type="submit" className="min-h-11 rounded-r-md border border-l-0 border-stone-400 bg-stone-100 px-3 text-sm font-medium hover:bg-pen hover:text-white">
            Set
          </button>
        </form>
      </div>
    </div>
  );
}
