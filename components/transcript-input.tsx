import type { FormEvent } from "react";
import { MAX_TRANSCRIPT_LENGTH } from "@/lib/extract-request";
import { PRIMARY_BUTTON, TEXT_BUTTON } from "./button-styles";

interface TranscriptInputProps {
  transcript: string;
  isDisabled: boolean;
  isDrafting: boolean;
  /** The draft already covers this exact text, so drafting again would only lose answers. */
  isCurrent: boolean;
  shouldFocus: boolean;
  error: string | null;
  onChange: (transcript: string) => void;
  onSubmit: () => void;
  /** Null once there is a prescription to edit. */
  onWriteByHand: (() => void) | null;
}

export function TranscriptInput({ transcript, isDisabled, isDrafting, isCurrent, shouldFocus, error, onChange, onSubmit, onWriteByHand }: TranscriptInputProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <h1 className="text-3xl font-bold">
        <label htmlFor="transcript">The conversation</label>
      </h1>
      <p id="transcript-help" className="text-sm text-stone-600">
        In Hindi, English or a mix. Correct anything that was misheard.
      </p>
      <textarea
        id="transcript"
        aria-describedby="transcript-help"
        value={transcript}
        onChange={(event) => onChange(event.target.value)}
        maxLength={MAX_TRANSCRIPT_LENGTH}
        disabled={isDisabled}
        rows={12}
        placeholder={"Doctor: Kya hua?\nPatient: Do din se bukhar hai.\nDoctor: Koi allergy?"}
        autoFocus={shouldFocus}
        className="w-full resize-y rounded-md border border-stone-400 bg-white p-3 leading-relaxed placeholder:text-stone-500 disabled:text-stone-500"
      />
      {isCurrent ? (
        <a href="#questions" className={`${PRIMARY_BUTTON} flex items-center justify-center`}>Continue</a>
      ) : (
        <button
          type="submit"
          disabled={isDisabled || transcript.trim() === ""}
          className={`${PRIMARY_BUTTON} w-full`}
        >
          {isDrafting ? "Reading the whole conversation…" : "Draft prescription"}
        </button>
      )}
      {error && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </p>
      )}
      {onWriteByHand && !isDrafting && (
        <button type="button" className={TEXT_BUTTON} disabled={isDisabled} onClick={onWriteByHand}>
          Write the prescription by hand
        </button>
      )}
    </form>
  );
}
