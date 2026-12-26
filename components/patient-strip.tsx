import { ageAndGender, type Patient } from "@/lib/patients";
import { PatientCapsules } from "./patient-capsules";

interface PatientStripProps {
  patient: Patient;
  patients: Patient[];
  onChoose: (token: number) => void;
}

/** Stays on every step, so the doctor can always see whose visit this is. */
export function PatientStrip({ patient, patients, onChoose }: PatientStripProps) {
  const others = patients.filter((item) => !item.isSeen && item.token !== patient.token);
  return (
    <details key={patient.token} className="group bg-white print:hidden">
      <summary className="flex min-h-14 list-none items-stretch [&::-webkit-details-marker]:hidden">
        <span className="flex w-14 shrink-0 items-center justify-center bg-pen pt-1 text-xl font-bold text-white">{patient.token}</span>
        <span className="flex grow flex-wrap items-baseline justify-between gap-x-4 self-center px-4 py-1.5 pt-2.5">
          <span>
            <span className="mr-3 text-lg font-semibold">{patient.name}</span>
            <span className="text-stone-700">{ageAndGender(patient)}</span>
          </span>
          {others.length > 0 && <span className="text-sm font-medium text-pen underline underline-offset-4">Wrong patient?</span>}
        </span>
      </summary>
      {others.length > 0 && (
        <div className="bg-wall-paint p-4">
          <p className="mb-3">Tap the right one. The conversation is kept.</p>
          <PatientCapsules patients={others} loadedToken={null} onChoose={onChoose} />
        </div>
      )}
    </details>
  );
}
