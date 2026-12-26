import { useState } from "react";
import { SECONDARY_BUTTON } from "./button-styles";

/** Clearing can't be undone, so it takes a second tap. */
export function NewPatientButton({ isDisabled, onConfirm }: { isDisabled: boolean; onConfirm: () => void }) {
  const [isAsking, setIsAsking] = useState(false);

  if (!isAsking) {
    return (
      <button type="button" className={SECONDARY_BUTTON} disabled={isDisabled} onClick={() => setIsAsking(true)}>
        New patient
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-sm">Clear this visit?</p>
      <button type="button" className={SECONDARY_BUTTON} disabled={isDisabled} onClick={() => { setIsAsking(false); onConfirm(); }}>
        Yes, clear it
      </button>
      <button type="button" className={SECONDARY_BUTTON} onClick={() => setIsAsking(false)}>
        Keep it
      </button>
    </div>
  );
}
