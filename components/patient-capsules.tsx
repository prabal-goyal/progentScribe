import { ageAndGender, type Patient } from "@/lib/patients";
import { CheckIcon } from "./icons";

interface PatientCapsulesProps {
  patients: Patient[];
  loadedToken: number | null;
  onChoose: (token: number) => void;
}

/** Shaped like a two-colour capsule: the token on one half, the patient on the other. */
export function PatientCapsules({ patients, loadedToken, onChoose }: PatientCapsulesProps) {
  return (
    <ul className="grid gap-2.5">
      {patients.map((patient) => {
        const isLoaded = patient.token === loadedToken;
        return (
          <li key={patient.token}>
            <button
              type="button"
              aria-pressed={isLoaded}
              disabled={patient.isSeen}
              onClick={() => onChoose(patient.token)}
              className="group flex min-h-14 w-full items-stretch overflow-hidden rounded-full border-2 border-transparent bg-white pt-0 text-left hover:border-pen active:scale-[0.98] aria-pressed:border-pen disabled:bg-white/50 disabled:text-stone-600 disabled:hover:border-transparent"
            >
              <span className="flex w-20 shrink-0 items-center justify-center bg-wall-paint pt-1 text-2xl font-bold group-hover:bg-pen-tint group-aria-pressed:bg-pen group-aria-pressed:text-white group-disabled:bg-wall-paint/40">
                {patient.isSeen ? <CheckIcon className="size-6" /> : patient.token}
              </span>
              <span className="flex min-w-0 grow flex-wrap items-baseline gap-x-3 self-center py-1.5 pr-6 pl-4">
                <span className="text-lg font-semibold break-words">{patient.name}</span>
                <span className="text-stone-700">{ageAndGender(patient)}</span>
                {patient.isSeen && <span className="text-sm">Seen</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
