import type { FormEvent } from "react";
import { MAX_TRANSCRIPT_LENGTH } from "@/lib/extract-request";
import { PRIMARY_BUTTON } from "./button-styles";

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
}

export function TranscriptInput({ transcript, isDisabled, isDrafting, isCurrent, shouldFocus, error, onChange, onSubmit }: TranscriptInputProps) {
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
        autoFocus={shouldFocus}
        className="w-full resize-y rounded-md border border-stone-400 bg-white p-3 leading-relaxed disabled:text-stone-500"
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
    </form>
  );
}
