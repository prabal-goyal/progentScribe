import { useToday } from "@/hooks/use-today";
import { ageAndGender, type NewPatient, type Patient } from "@/lib/patients";
import { AddPatient } from "./add-patient";
import { AskingSlip } from "./asking-slip";
import { PatientCapsules } from "./patient-capsules";

/** Sits directly above the record button, so the doctor sees who is being recorded. */
export function LoadedPatient({ patient }: { patient: Patient | null }) {
  const today = useToday();
  return (
    <div>
      <h1 className="text-lg font-medium">The scribe that asks before the patient leaves</h1>
      <div aria-live="polite" className="mt-6">
        {patient ? (
          <div key={patient.token} className="screen-enter">
            <p className="text-stone-700">Now with you, token {patient.token}</p>
            <p className="mt-1 text-5xl leading-[1.05] font-bold tracking-tight break-words sm:text-6xl">{patient.name}</p>
            <p className="mt-3 text-xl">
              {ageAndGender(patient)}
              {today && <span className="ml-4 text-stone-700">{today}</span>}
            </p>
          </div>
        ) : (
          <div className="screen-enter">
            <p className="text-4xl font-bold">Everyone has been seen</p>
            <p className="mt-3 text-xl">The next patient appears here when reception adds them.</p>
          </div>
        )}
      </div>
    </div>
  );
}

interface TodaysListProps {
  patients: Patient[];
  loadedToken: number | null;
  onChoose: (token: number) => void;
  onAdd: (patient: NewPatient) => void;
}

export function TodaysList({ patients, loadedToken, onChoose, onAdd }: TodaysListProps) {
  const waiting = patients.filter((patient) => !patient.isSeen).length;
  return (
    <section aria-labelledby="list-heading">
      <h2 id="list-heading" className="flex items-baseline justify-between gap-4 text-xl font-semibold">
        Today&apos;s patients
        <span className="text-base font-normal text-stone-700">{waiting} waiting</span>
      </h2>
      <div className="mt-4">
        <PatientCapsules patients={patients} loadedToken={loadedToken} onChoose={onChoose} />
      </div>
      <AddPatient onAdd={onAdd} />
    </section>
  );
}

/** The painted lower half of the wall. */
export function HomeExample() {
  return (
    <section
      aria-labelledby="example-heading"
      className="relative grid items-center gap-8 bg-wall-paint py-10 shadow-[0_0_0_100vmax_var(--color-wall-paint)] [clip-path:inset(0_-100vmax_-100vmax)] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-wall-line before:shadow-[0_0_0_100vmax_var(--color-wall-line)] before:[clip-path:inset(0_-100vmax)] lg:col-span-2 lg:grid-cols-2"
    >
      <div>
        <h2 id="example-heading" className="max-w-sm text-3xl font-bold text-balance">It asks about what you didn&apos;t say</h2>
        <p className="mt-3 max-w-md text-lg">
          Talk to your patient as usual. It writes the prescription and asks before they leave. Try it on this one.
        </p>
      </div>
      <AskingSlip />
    </section>
  );
}
