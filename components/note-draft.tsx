import type { ReactNode } from "react";
import { frequencyProblem } from "@/lib/checks/evidence";
import { describeMissing } from "@/lib/checks/review";
import { findDrug } from "@/lib/drugs";
import type { MedicineText } from "@/lib/edit-note";
import type { FactRef } from "@/lib/facts";
import type { Evidence, Medicine, Note } from "@/lib/note-schema";
import { AddToNote, type AddTarget } from "./add-to-note";
import { EvidenceLine } from "./evidence-line";
import { FactEditor, type FactActions } from "./fact-editor";
import { MedicineForm } from "./medicine-form";

export interface DraftActions extends FactActions {
  onEditMedicine: (id: string, text: MedicineText) => void;
  onRemoveMedicine: (id: string) => void;
  onAdd: (target: AddTarget, text: string) => void;
  onAddMedicine: (text: MedicineText) => void;
  onNoAllergies: () => void;
}

type ListSection = Extract<FactRef, { index: number }>["section"];

interface NoteDraftProps {
  note: Note;
  mentions: string[];
  transcript: string;
  actions: DraftActions;
  /** Written without the AI, so there are no heard words to show. */
  isHandwritten: boolean;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-4 border-t border-stone-200 py-3 first:border-t-0 sm:grid-cols-[9rem_1fr]">
      <h3 className="py-1 text-sm font-semibold text-stone-600">{title}</h3>
      <div>{children}</div>
    </section>
  );
}

interface FactLineProps {
  section: ListSection;
  index: number;
  item: Evidence;
  /** A second statement on the same line, such as a symptom's duration. */
  detail?: { kind: "duration" | "reaction" | "details"; label: string; item: Evidence | null };
  transcript: string;
  actions: FactActions;
  children: ReactNode;
}

function FactLine({ section, index, item, detail, transcript, actions, children }: FactLineProps) {
  return (
    <EvidenceLine
      name={item.value}
      onDelete={() => actions.onRemove({ section, index, detail: null })}
      sources={[item, detail?.item ?? null]}
      transcript={transcript}
      editor={
        <>
          <FactEditor label="Correct it" value={item.value} factRef={{ section, index, detail: null }} actions={actions} />
          {detail?.item && (
            <FactEditor
              label={detail.label}
              value={detail.item.value}
              factRef={{ section, index, detail: detail.kind }}
              actions={actions}
            />
          )}
        </>
      }
    >
      {children}
    </EvidenceLine>
  );
}

interface FactsProps {
  title: string;
  section: ListSection;
  items: Evidence[];
  transcript: string;
  actions: FactActions;
}

function Facts({ title, section, items, transcript, actions }: FactsProps) {
  if (items.length === 0) return null;
  return (
    <Section title={title}>
      {items.map((item, index) => (
        <FactLine key={`${item.value}-${index}`} {...{ section, index, item, transcript, actions }}>
          {item.value}
        </FactLine>
      ))}
    </Section>
  );
}

function MedicineLine({ medicine, transcript, actions }: { medicine: Medicine; transcript: string; actions: DraftActions }) {
  const { name, strength, form, amount, frequency, duration, timing, asNeeded, instructions } = medicine;
  const details = [form, amount, frequency, asNeeded, timing, duration, instructions];
  const missing = describeMissing(medicine);
  const isListed = findDrug(name.value)?.exact ?? false;

  return (
    <EvidenceLine
      name={name.value}
      onDelete={() => actions.onRemoveMedicine(medicine.id)}
      sources={[name, strength, ...details]}
      transcript={transcript}
      isDoubtful={frequency !== null && frequencyProblem(frequency, transcript) !== null}
      editor={<MedicineForm medicine={medicine} submitLabel="Save" onSubmit={(text) => actions.onEditMedicine(medicine.id, text)} />}
    >
      <span className="font-semibold">
        {name.value} {strength?.value}
      </span>
      {!isListed && (
        <span className="ml-2 rounded bg-stone-200 px-1.5 py-0.5 text-xs">Not in our list, not checked</span>
      )}
      <span className="block text-sm">{details.flatMap((item) => item?.value ?? []).join(" · ")}</span>
      {missing && (
        <span className="block text-sm font-medium text-amber-900">{missing}</span>
      )}
    </EvidenceLine>
  );
}

export function NoteDraft({ note, mentions, transcript, actions, isHandwritten }: NoteDraftProps) {
  return (
    <section aria-labelledby="draft-heading" className="screen-enter space-y-4">
      <h1 id="draft-heading" className="text-3xl font-bold">Prescription</h1>
      <p className="text-stone-700">
        {isHandwritten
          ? "Add each line yourself. The same checks run before you approve."
          : "Tap Edit to see what was heard, or to change it."}
      </p>
      <div className="bg-white p-5 sm:p-7">

      {note.urgentAction && (
        <div className="mb-3 rounded-md bg-red-800 px-3 py-2 font-semibold text-white">
          Urgent: {note.urgentAction.value}
          <button
            type="button"
            className="ml-3 min-h-11 text-sm font-normal underline"
            onClick={() => actions.onRemove({ section: "urgentAction" })}
          >
            Not urgent, remove
          </button>
        </div>
      )}

      <Section title="Allergies">
        {note.allergies.length === 0 && <p className="py-1">Not asked</p>}
        {note.allergies.map((allergy, index) => (
          <FactLine
            key={`${allergy.value}-${index}`}
            section="allergies"
            item={allergy}
            detail={{ kind: "reaction", label: "Reaction", item: allergy.reaction }}
            {...{ index, transcript, actions }}
          >
            <span className={allergy.status === "reported" && allergy.person === "patient" ? "font-semibold text-red-800" : ""}>
              {allergy.status === "denied" ? `Denied: ${allergy.value}` : allergy.value}
              {allergy.reaction && ` (${allergy.reaction.value})`}
              {allergy.person === "other" && ", in a relative, not the patient"}
            </span>
          </FactLine>
        ))}
      </Section>

      <Section title="Medicines">
        {note.medicines.length === 0 && <p className="py-1">None prescribed</p>}
        {note.medicines.map((medicine) => (
          <MedicineLine key={JSON.stringify(medicine)} medicine={medicine} transcript={transcript} actions={actions} />
        ))}
      </Section>

      <Facts title="Patient" section="patientDetails" items={note.patientDetails} {...{ transcript, actions }} />
      {note.symptoms.length > 0 && (
        <Section title="Symptoms">
          {note.symptoms.map((symptom, index) => (
            <FactLine
              key={`${symptom.value}-${index}`}
              section="symptoms"
              item={symptom}
              detail={{ kind: "duration", label: "Duration", item: symptom.duration }}
              {...{ index, transcript, actions }}
            >
              {symptom.status === "absent" && <strong>No </strong>}
              {symptom.value}
              {symptom.duration && `, ${symptom.duration.value}`}
            </FactLine>
          ))}
        </Section>
      )}
      <Facts title="History" section="history" items={note.history} {...{ transcript, actions }} />
      <Facts title="Family history" section="familyHistory" items={note.familyHistory} {...{ transcript, actions }} />
      {note.currentMedicines.length > 0 && (
        <Section title="Already taking">
          {note.currentMedicines.map((item, index) => (
            <FactLine
              key={`${item.value}-${index}`}
              section="currentMedicines"
              item={item}
              detail={{ kind: "details", label: "Details", item: item.details }}
              {...{ index, transcript, actions }}
            >
              {item.value}
              {item.details && `, ${item.details.value}`}
              {item.action !== "unspecified" && <strong> ({item.action})</strong>}
            </FactLine>
          ))}
        </Section>
      )}
      <Facts title="Vitals" section="vitals" items={note.vitals} {...{ transcript, actions }} />
      <Facts title="Examination" section="examination" items={note.examination} {...{ transcript, actions }} />
      <Facts title="Test results" section="testResults" items={note.testResults} {...{ transcript, actions }} />
      {note.diagnoses.length > 0 && (
        <Section title="Diagnosis">
          {note.diagnoses.map((diagnosis, index) => (
            <FactLine key={`${diagnosis.value}-${index}`} section="diagnoses" item={diagnosis} {...{ index, transcript, actions }}>
              {diagnosis.value}
              {diagnosis.certainty === "suspected" && " (suspected)"}
            </FactLine>
          ))}
        </Section>
      )}
      <Facts title="Tests to do" section="testsOrdered" items={note.testsOrdered} {...{ transcript, actions }} />
      <Facts title="Advice" section="advice" items={note.advice} {...{ transcript, actions }} />
      {note.followUp && (
        <Section title="Follow-up">
          <EvidenceLine
            key={note.followUp.value}
            name={note.followUp.value}
            onDelete={() => actions.onRemove({ section: "followUp" })}
            sources={[note.followUp]}
            transcript={transcript}
            editor={
              <FactEditor label="Correct it" value={note.followUp.value} factRef={{ section: "followUp" }} actions={actions} />
            }
          >
            {note.followUp.value}
          </EvidenceLine>
        </Section>
      )}

      {mentions.length > 0 && (
        <Section title="Also note">
          <ul className="list-disc space-y-1 py-1 pl-4 text-sm">
            {mentions.map((mention) => (
              <li key={mention}>{mention}</li>
            ))}
          </ul>
        </Section>
      )}

      <AddToNote
        startsOpen={isHandwritten}
        filledSections={[...(note.followUp ? ["followUp" as const] : []), ...(note.urgentAction ? ["urgentAction" as const] : [])]}
        hasAllergies={note.allergies.length > 0}
        onAdd={actions.onAdd}
        onAddMedicine={actions.onAddMedicine}
        onNoAllergies={actions.onNoAllergies}
      />

      <p className="border-t border-stone-200 pt-3 text-sm text-stone-600">
        We check only common medicines, and not interactions or doses for children, pregnancy or kidney disease. No
        warning does not mean it is safe.
      </p>
      </div>
    </section>
  );
}
