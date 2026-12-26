import { SAMPLES } from "@/lib/samples";
import { AskingSlip } from "./asking-slip";
import { SECONDARY_BUTTON } from "./button-styles";

export function HomeIntro() {
  return (
    <div>
      <h1 className="max-w-lg text-5xl leading-[1.05] font-bold tracking-tight sm:text-6xl">
        The scribe that asks before the patient leaves
      </h1>
      <p className="mt-5 max-w-md text-xl leading-snug">
        Talk to your patient as usual. It writes the prescription and asks about whatever wasn&apos;t said.
      </p>
    </div>
  );
}

/** The slip sits beside the main button. The samples are the painted lower half of the wall. */
export function HomeExamples({ onChoose }: { onChoose: (transcript: string) => void }) {
  return (
    <>
      <AskingSlip />
      <section
        aria-labelledby="samples-heading"
        className="relative bg-wall-paint py-8 shadow-[0_0_0_100vmax_var(--color-wall-paint)] [clip-path:inset(0_-100vmax_-100vmax)] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-wall-line before:shadow-[0_0_0_100vmax_var(--color-wall-line)] before:[clip-path:inset(0_-100vmax)] lg:col-span-2"
      >
        <h2 id="samples-heading" className="text-xl font-semibold">Or open a made-up visit</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {SAMPLES.map(({ label, transcript }) => (
            <li key={label}>
              <button type="button" className={`${SECONDARY_BUTTON} text-lg`} onClick={() => onChoose(transcript)}>{label}</button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
