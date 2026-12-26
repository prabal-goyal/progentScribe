import type { Question } from "@/lib/checks/review";
import { QuestionCard, type QuestionActions } from "./question-card";

interface QuestionListProps {
  /** Most serious first. */
  questions: Question[];
  answeredCount: number;
  actions: QuestionActions;
}

/** One question at a time, so a busy doctor only ever has one thing to decide. */
export function QuestionList({ questions, answeredCount, actions }: QuestionListProps) {
  const [current] = questions;
  const total = answeredCount + questions.length;
  return (
    <section aria-labelledby="questions-heading" className="screen-enter space-y-4">
      <h1 id="questions-heading" className="text-3xl font-bold">
        {current ? "Before the patient leaves" : "Nothing left to ask"}
      </h1>
      {total > 0 && (
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-white">
          <div
            className="h-full origin-left rounded-full bg-pen transition-transform duration-500"
            style={{ transform: `scaleX(${answeredCount / total})` }}
          />
        </div>
      )}
      <p aria-live="polite" className="text-stone-700">
        {current
          ? `${questions.length} ${questions.length === 1 ? "question" : "questions"} left`
          : "Read the prescription once, then approve it."}
      </p>
      {current && <QuestionCard key={current.id} question={current} actions={actions} />}
    </section>
  );
}
