import { PRIMARY_BUTTON } from "./button-styles";

interface ApprovalBarProps {
  openQuestionCount: number;
  isOutOfDate: boolean;
  isEmpty: boolean;
  isApproved: boolean;
  onApprove: () => void;
}

function blockedReason({ openQuestionCount, isOutOfDate, isEmpty }: Pick<ApprovalBarProps, "openQuestionCount" | "isOutOfDate" | "isEmpty">): string | null {
  if (isOutOfDate) return "Draft again, or undo the change to the conversation, first.";
  if (isEmpty) return "The prescription is empty. Add something first.";
  if (openQuestionCount === 0) return null;
  return `Answer or skip ${openQuestionCount === 1 ? "the last question" : `the ${openQuestionCount} questions`} first.`;
}

export function ApprovalBar({ openQuestionCount, isOutOfDate, isEmpty, isApproved, onApprove }: ApprovalBarProps) {
  if (isApproved) {
    return (
      <div className="space-y-2">
        <a href="#print" className={`${PRIMARY_BUTTON} flex items-center justify-center`}>Go to print</a>
        <p className="text-sm text-stone-700">Approved. Changing anything here removes the approval.</p>
      </div>
    );
  }
  if (openQuestionCount > 0 && !isOutOfDate && !isEmpty) {
    return (
      <div className="space-y-2">
        <a href="#questions" className={`${PRIMARY_BUTTON} flex items-center justify-center`}>Go to questions</a>
        <p className="text-sm text-stone-700">{blockedReason({ openQuestionCount, isOutOfDate, isEmpty })}</p>
      </div>
    );
  }
  const reason = blockedReason({ openQuestionCount, isOutOfDate, isEmpty });
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={`${PRIMARY_BUTTON} w-full`}
        disabled={reason !== null}
        aria-describedby="approval-help"
        onClick={onApprove}
      >
        Approve
      </button>
      <p id="approval-help" className="text-sm text-stone-600">
        {reason ?? "By approving, you confirm that you have read the whole draft."}
      </p>
    </div>
  );
}
