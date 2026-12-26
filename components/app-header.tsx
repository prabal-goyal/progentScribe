import type { Screen } from "@/hooks/use-screen";
import { CheckIcon } from "./icons";
import { NewPatientButton } from "./new-patient-button";

const STEPS: { screen: Screen; label: string }[] = [
  { screen: "visit", label: "Visit" },
  { screen: "questions", label: "Questions" },
  { screen: "prescription", label: "Prescription" },
  { screen: "print", label: "Print" },
];

interface AppHeaderProps {
  current: Screen;
  /** Screens that can be opened now. The others show as not ready yet. */
  available: Screen[];
  hasVisit: boolean;
  isBusy: boolean;
  questionCount: number;
  isApproved: boolean;
  onNewPatient: () => void;
}

export function AppHeader({ current, available, hasVisit, isBusy, questionCount, isApproved, onNewPatient }: AppHeaderProps) {
  const done: Partial<Record<Screen, boolean>> = {
    visit: available.includes("questions"),
    questions: available.includes("questions") && questionCount === 0,
    prescription: isApproved,
  };

  return (
    <header className="bg-white print:hidden">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-8 px-4 py-2">
        <a href={isBusy ? undefined : "#home"} className="py-2 text-xl font-bold text-pen">OPD Scribe</a>
        {hasVisit && (
          <>
            <NewPatientButton key={String(isApproved)} isDisabled={isBusy} isApproved={isApproved} onConfirm={onNewPatient} />
            <nav aria-label="Steps of this visit" className="w-full md:order-first md:mx-auto md:w-auto">
              <ol className="flex justify-between gap-1 md:gap-4">
                {STEPS.map(({ screen, label }) => {
                  const isOpen = available.includes(screen) && !isBusy;
                  const style = "flex min-h-11 items-center gap-1.5 border-b-4 px-1.5 pt-1 sm:px-3";
                  return (
                    <li key={screen}>
                      {isOpen ? (
                        <a
                          href={`#${screen}`}
                          aria-current={current === screen ? "step" : undefined}
                          className={`${style} border-transparent hover:border-pen/40 hover:text-pen aria-[current=step]:border-pen aria-[current=step]:font-semibold`}
                        >
                          {label}
                          {done[screen] && <CheckIcon className="pop size-4 text-wall-line" />}
                          {screen === "questions" && questionCount > 0 && (
                            <span key={questionCount} className="pop rounded-full bg-marker px-2 text-sm font-semibold">{questionCount}</span>
                          )}
                        </a>
                      ) : (
                        <span aria-disabled className={`${style} text-stone-500 ${current === screen ? "border-pen" : "border-transparent"}`}>
                          {label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
