import { useState } from "react";
import { SECONDARY_BUTTON } from "./button-styles";

interface NewPatientButtonProps {
  isDisabled: boolean;
  /** An unapproved visit is thrown away, and its patient goes on waiting. */
  isApproved: boolean;
  onConfirm: () => void;
}

/** Clearing can't be undone, so it takes a second tap. */
export function NewPatientButton({ isDisabled, isApproved, onConfirm }: NewPatientButtonProps) {
  const [isAsking, setIsAsking] = useState(false);

  if (!isAsking) {
    return (
      <button type="button" className={SECONDARY_BUTTON} disabled={isDisabled} onClick={() => setIsAsking(true)}>
        {isApproved ? "Next patient" : "Close visit"}
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-sm">{isApproved ? "Printed or copied it?" : "Clear this visit?"}</p>
      <button type="button" className={SECONDARY_BUTTON} disabled={isDisabled} onClick={() => { setIsAsking(false); onConfirm(); }}>
{isApproved ? "Yes, next patient" : "Yes, clear it"}
      </button>
      <button type="button" className={SECONDARY_BUTTON} onClick={() => setIsAsking(false)}>
        {isApproved ? "Not yet" : "Keep it"}
      </button>
    </div>
  );
}
