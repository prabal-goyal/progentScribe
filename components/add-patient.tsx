import { useId, useState, type FormEvent } from "react";
import { AGE_UNITS, GENDERS, newPatientSchema, type NewPatient } from "@/lib/patients";
import { SECONDARY_BUTTON } from "./button-styles";
import { TextField } from "./text-field";

/** Filled in at the front desk, so the doctor's screen only ever shows a finished entry. */
export function AddPatient({ onAdd }: { onAdd: (patient: NewPatient) => void }) {
  const [errors, setErrors] = useState<string[]>([]);
  const unitId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = newPatientSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!result.success) {
      setErrors(result.error.issues.map((issue) => issue.message));
      return;
    }
    setErrors([]);
    onAdd(result.data);
    form.reset();
  }

  return (
    <details className="mt-4">
      <summary className="flex min-h-11 items-center font-semibold text-pen">Reception: add a patient</summary>
      <form noValidate onSubmit={handleSubmit} className="screen-enter mt-2 space-y-4 bg-white p-5">
        <TextField label="Name (made-up)" name="name" placeholder="e.g. Asha Verma" autoComplete="off" maxLength={60} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Age" name="age" placeholder="e.g. 45" inputMode="numeric" autoComplete="off" maxLength={3} />
          <div>
            <label htmlFor={unitId} className="mb-1 block text-sm font-medium text-stone-700">Years or months</label>
            <select id={unitId} name="ageUnit" className="min-h-11 w-full rounded-md border border-stone-400 bg-white px-3 pt-1 text-base sm:text-sm">
              {AGE_UNITS.map((unit) => <option key={unit}>{unit}</option>)}
            </select>
          </div>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-medium text-stone-700">Gender</legend>
          <div className="flex flex-wrap gap-x-5">
            {GENDERS.map((gender) => (
              <label key={gender} className="flex min-h-11 cursor-pointer items-center gap-2">
                <input type="radio" name="gender" value={gender} className="size-5 accent-pen" />
                <span className="pt-1">{gender}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {errors.length > 0 && (
          <ul role="alert" className="text-sm font-medium text-red-900">
            {errors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        )}
        <button type="submit" className={SECONDARY_BUTTON}>Add to today&apos;s list</button>
      </form>
    </details>
  );
}
