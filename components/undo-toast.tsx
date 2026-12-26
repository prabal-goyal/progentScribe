import { CheckIcon } from "./icons";

export function UndoToast({ message, onUndo }: { message: string; onUndo: () => void }) {
  return (
    <div className="toast pointer-events-none fixed inset-x-0 bottom-5 z-10 flex justify-center px-4 print:hidden">
      <div role="status" className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-1.5 pr-2 pl-5 text-white shadow-lg">
        <CheckIcon />
        <span>{message}</span>
        <button type="button" onClick={onUndo} className="min-h-11 rounded-full px-4 font-semibold text-marker hover:bg-white/15">
          Undo
        </button>
      </div>
    </div>
  );
}
