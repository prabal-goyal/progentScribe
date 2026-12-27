import { useState } from "react";
import type { FactRef } from "@/lib/facts";
import type { MissingField, Question, VerifyTarget } from "@/lib/checks/review";
import { SECONDARY_BUTTON } from "./button-styles";
import { ChoiceInput } from "./choice-input";

export interface QuestionActions {
  onDismiss: (questionId: string) => void;
  onReplace: (medicineId: string, name: string) => void;
  onCorrectName: (medicineId: string, name: string) => void;
  onConfirmName: (medicineId: string) => void;
  onSettle: (target: VerifyTarget, value: string) => void;
  onRemove: (medicineId: string) => void;
  onRemoveFact: (ref: FactRef) => void;
  onStopCurrent: (index: number) => void;
  onAnswer: (medicineId: string, field: MissingField, answer: string) => void;
}

const FREQUENCIES = ["Once daily", "Twice daily", "3 times daily"];
const DAILY_LIMITS = ["Up to 2 times a day", "Up to 3 times a day", "Up to 4 times a day"];
const FOLLOW_UPS = ["After 3 days", "After 5 days", "After 1 week", "After 1 month", "If not better"];
const WHEN_NEEDED = "Only when needed";

const DISMISS_LABELS: Record<Question["kind"], string> = {
  allergy: "Keep, I've considered this",
  duplicate: "Keep both",
  name: "Yes, it's right",
  verify: "Yes, it's right",
  strength: "Yes, it's right",
  caution: "I've checked the medicines",
  note: "Noted",
  patient: "Yes, it's this patient",
  missing: "Skip, leave blank",
  followUp: "Skip, leave blank",
};

function Quotes({ quotes }: { quotes: string[] }) {
  // A quote that sits inside a longer one adds nothing.
  const distinct = quotes.filter((quote) => !quotes.some((other) => other !== quote && other.includes(quote)));
  return distinct.map((quote) => (
    <p key={quote} className="mt-1 text-sm text-stone-700">
      Heard: <q>{quote}</q>
    </p>
  ));
}

export function QuestionCard({ question, actions }: { question: Question; actions: QuestionActions }) {
  const [isReplacing, setIsReplacing] = useState(false);
  const isSerious = ["allergy", "caution", "patient"].includes(question.kind);
  const medicineId = "medicineId" in question ? question.medicineId : null;
  const currentIndex = question.kind === "caution" ? question.currentMedicineIndex : undefined;
  const factRef = question.kind === "verify" && question.target.type === "fact" ? question.target.ref : null;

  function handleAccept() {
    if (question.kind === "verify") actions.onSettle(question.target, question.value);
    else if (question.kind === "name") actions.onConfirmName(question.medicineId);
    else actions.onDismiss(question.id);
  }

  return (
    <article className={`question-enter border-l-4 bg-white p-5 sm:p-7 ${isSerious ? "border-red-700" : "border-amber-500"}`}>
      <h2 className={`text-xl font-semibold ${isSerious ? "text-red-900" : ""}`}>{question.title}</h2>
      <p className="mt-0.5 text-sm text-stone-700">{question.detail}</p>
      <Quotes quotes={question.quotes} />

      {question.kind === "missing" && (
        <div className="mt-3 space-y-3">
          {question.fields.includes("strength") && (
            <ChoiceInput
              label="What strength?"
              choices={question.strengths.map((strength) => `${strength} mg`)}
              placeholder="e.g. 250 mg"
              onAnswer={(answer) => actions.onAnswer(question.medicineId, "strength", answer)}
            />
          )}
          {question.fields.includes("amount") && (
            <ChoiceInput
              label="How much each time?"
              choices={question.amounts}
              placeholder={`e.g. ${question.amounts[0]}`}
              onAnswer={(answer) => actions.onAnswer(question.medicineId, "amount", answer)}
            />
          )}
          {question.fields.includes("frequency") && (
            <ChoiceInput
              label={question.isAsNeeded ? "At most how many times a day?" : "How often?"}
              choices={question.isAsNeeded ? DAILY_LIMITS : [...FREQUENCIES, WHEN_NEEDED]}
              placeholder={question.isAsNeeded ? "e.g. 1 time a day" : "e.g. 1-0-1"}
              onAnswer={(answer) => actions.onAnswer(question.medicineId, "frequency", answer)}
            />
          )}
          {question.fields.includes("duration") && (
            <ChoiceInput
              label="For how long?"
              choices={["3 days", "5 days", "7 days"]}
              placeholder="e.g. 2 weeks"
              onAnswer={(answer) => actions.onAnswer(question.medicineId, "duration", answer)}
            />
          )}
        </div>
      )}

      {question.kind === "followUp" && (
        <div className="mt-3">
          <ChoiceInput
            label="Next visit"
            choices={FOLLOW_UPS}
            placeholder="e.g. After 2 weeks"
            onAnswer={(answer) => actions.onSettle({ type: "fact", ref: { section: "followUp" } }, answer)}
          />
        </div>
      )}

      {question.kind === "name" && !isReplacing && (
        <div className="mt-3">
          <ChoiceInput
            label={
              question.suggestions.length > 0
                ? "Did you mean one of these? The dose is kept."
                : "Misheard? Correct the name. The dose is kept."
            }
            choices={question.suggestions}
            placeholder="Name and strength"
            onAnswer={(name) => actions.onCorrectName(question.medicineId, name)}
          />
        </div>
      )}

      {question.kind === "verify" && (
        <div className="mt-3">
          <ChoiceInput
            label={question.suggestions?.length ? "Did you mean one of these?" : "Or correct it"}
            choices={question.suggestions ?? []}
            placeholder="Correct value"
            onAnswer={(value) => actions.onSettle(question.target, value)}
          />
        </div>
      )}

      {isReplacing && medicineId ? (
        <div className="mt-3">
          <ChoiceInput
            label="Which medicine instead? The old dose is cleared."
            choices={[]}
            placeholder="Name and strength"
            onAnswer={(name) => actions.onReplace(medicineId, name)}
          />
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {medicineId && question.kind !== "missing" && (
            <>
              <button type="button" className={SECONDARY_BUTTON} onClick={() => setIsReplacing(true)}>
                {question.kind === "name" ? "Prescribe something else" : "Change medicine"}
              </button>
              <button type="button" className={SECONDARY_BUTTON} onClick={() => actions.onRemove(medicineId)}>
                Remove it
              </button>
            </>
          )}
          {currentIndex !== undefined && (
            <button type="button" className={SECONDARY_BUTTON} onClick={() => actions.onStopCurrent(currentIndex)}>
              Stop this medicine
            </button>
          )}
          {factRef && (
            <button type="button" className={SECONDARY_BUTTON} onClick={() => actions.onRemoveFact(factRef)}>
              No, remove it
            </button>
          )}
          <button type="button" className={SECONDARY_BUTTON} onClick={handleAccept}>
            {currentIndex !== undefined ? DISMISS_LABELS.allergy : DISMISS_LABELS[question.kind]}
          </button>
        </div>
      )}
    </article>
  );
}
