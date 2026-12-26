import type { ReactNode } from "react";
import { evidenceProblem } from "@/lib/checks/evidence";
import type { Evidence } from "@/lib/note-schema";
import { PencilIcon, TrashIcon } from "./icons";

interface EvidenceLineProps {
  children: ReactNode;
  sources: (Evidence | null)[];
  transcript: string;
  editor: ReactNode;
  /** What the delete button removes, for screen readers. */
  name: string;
  onDelete: () => void;
  /** A doubt found by a check that looks at more than one line's proof. */
  isDoubtful?: boolean;
}

export function EvidenceLine({ children, sources, transcript, editor, name, onDelete, isDoubtful = false }: EvidenceLineProps) {
  const items = sources.filter((item) => item !== null);
  const needsCheck = isDoubtful || items.some((item) => evidenceProblem(item, transcript) !== null);
  const quotes = [...new Set(items.flatMap((item) => item.quote ?? []))];
  const hasDoctorEntry = items.some((item) => item.quote === null);

  return (
    <div className="flex items-start gap-1">
      <details className="group min-w-0 grow">
        <summary className="-ml-2 flex min-h-11 list-none items-start justify-between gap-3 rounded px-2 py-1.5 hover:bg-pen-tint group-open:bg-pen-tint [&::-webkit-details-marker]:hidden">
          <span>
            {children}
            {needsCheck && (
              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-950">
                Please verify
              </span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-pen">
            <PencilIcon className="size-4" />
            Edit
          </span>
        </summary>
        <div className="screen-enter mb-3 mt-2 border-l-4 border-pen-tint pl-3 text-sm text-stone-700">
          {quotes.map((quote) => (
            <p key={quote}>
              Heard: <q>{quote}</q>
            </p>
          ))}
          {hasDoctorEntry && <p>Entered by the doctor</p>}
          {editor}
        </div>
      </details>
      <button
        type="button"
        aria-label={`Delete ${name}`}
        title="Delete"
        onClick={onDelete}
        className="flex size-11 shrink-0 items-center justify-center rounded text-red-800 hover:bg-red-50"
      >
        <TrashIcon className="size-5" />
      </button>
    </div>
  );
}
