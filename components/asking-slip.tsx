import { useState } from "react";
import { patientPhrases, type Language } from "@/lib/patient-phrases";
import { SECONDARY_BUTTON } from "./button-styles";
import { CheckIcon } from "./icons";

const SPOKEN = "Dolo 650 likh raha hoon, din mein teen baar.";
const FREQUENCY = "3 times a day";
const DURATIONS = ["3 days", "5 days", "7 days"];
const LANGUAGES: [Language, string][] = [["hi", "हिन्दी"], ["en", "English"]];

function patientLine(duration: string, language: Language): string {
  return [FREQUENCY, duration]
    .flatMap((text) => patientPhrases(text) ?? [])
    .map((phrase) => phrase[language])
    .join(", ");
}

/** A working example of the main idea: the blank is asked about, not filled in. */
export function AskingSlip() {
  const [duration, setDuration] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>("hi");

  return (
    <section
      aria-label="Example"
      className="bg-white p-6 shadow-[0_18px_40px_-24px_var(--color-ink)] transition-transform duration-300 hover:-translate-y-1 sm:p-8"
    >
      <p className="text-stone-700">The doctor says</p>
      <p className="speak mt-1 text-lg font-medium"><q>{SPOKEN}</q></p>

      <div className="mt-6 border-t-2 border-ink pt-4">
        <p className="text-2xl font-semibold">Dolo 650</p>
        <p className="mt-1 flex min-h-9 flex-wrap items-baseline gap-x-2 text-lg">
          <span>{FREQUENCY}, for</span>
          {duration
            ? <strong key={duration} className="pop text-pen">{duration}</strong>
            : <span className="highlight inline-block w-28 border-b-2 border-ink text-center">how long?</span>}
        </p>
      </div>

      <div aria-live="polite" className="mt-6 min-h-36">
        <p className="flex items-center gap-2 font-semibold">
          {duration ? <><CheckIcon className="size-5 text-pen" />The patient&apos;s sheet will say</> : "You didn't say for how many days. Tap one."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DURATIONS.map((choice) => (
            <button
              key={choice}
              type="button"
              aria-pressed={duration === choice}
              className={SECONDARY_BUTTON}
              onClick={() => setDuration(duration === choice ? null : choice)}
            >
              {choice}
            </button>
          ))}
        </div>
        {duration && (
          <div className="pop mt-4 flex flex-wrap items-center justify-between gap-2">
            <p lang={language} className="text-xl font-semibold">{patientLine(duration, language)}</p>
            <div role="group" aria-label="Patient sheet language" className="flex gap-1">
              {LANGUAGES.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={language === key}
                  onClick={() => setLanguage(key)}
                  className="min-h-11 px-2 text-stone-700 hover:text-pen aria-pressed:font-semibold aria-pressed:text-pen aria-pressed:underline aria-pressed:underline-offset-4"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
