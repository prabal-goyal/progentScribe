"use client";

import { useState } from "react";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { formatDate } from "@/hooks/use-today";
import { goTo, useRequestedScreen, useScrollToTop, type Screen } from "@/hooks/use-screen";
import { errorMessage, requestNote, type Speech } from "@/lib/api-client";
import { reviewNote, type MissingField, type Question } from "@/lib/checks/review";
import {
  addFact,
  addMedicine,
  confirmName,
  correctName,
  editMedicine,
  EMPTY_NOTE,
  enteredByDoctor,
  recordNoAllergies,
  removeMedicine,
  replaceMedicine,
  settleValue,
  stopCurrentMedicine,
  updateMedicine,
} from "@/lib/edit-note";
import { listFacts, removeFact, setFact } from "@/lib/facts";
import type { Note } from "@/lib/note-schema";
import {
  addPatient,
  ageAndGender,
  loadedPatient,
  markSeen,
  patientMismatches,
  TODAYS_PATIENTS,
  withRegisteredAge,
  type Patient,
} from "@/lib/patients";
import { AppHeader } from "./app-header";
import { ApprovalBar } from "./approval-bar";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "./button-styles";
import { DraftingSlip } from "./drafting-slip";
import { Handover } from "./handover";
import { HomeExample, LoadedPatient, TodaysList } from "./home-screen";
import { NoteDraft, type DraftActions } from "./note-draft";
import { PatientStrip } from "./patient-strip";
import type { QuestionActions } from "./question-card";
import { QuestionList } from "./question-list";
import { TranscriptInput } from "./transcript-input";
import { UndoToast } from "./undo-toast";
import { VoiceInput, type VoiceMode } from "./voice-input";

interface Change {
  /** Everything needed to go back to before the change. */
  note: Note;
  dismissedIds: string[];
  /** Where it was made. Undo is offered only there. */
  screen: Screen;
  message: string;
}

interface Draft {
  note: Note;
  /** The exact text the note came from. Proof is checked against this. */
  transcript: string;
  dismissedIds: string[];
  /** Drafting again would discard the doctor's answers, so it is never automatic then. */
  hasAnswers: boolean;
  isHandwritten: boolean;
  /** Set when the doctor approves. Every later edit clears it. */
  approvedAt: Date | null;
  changes: Change[];
}

/** A name loads by itself now, so a visit could be saved under the wrong one. */
function patientQuestions(note: Note, patient: Patient): Question[] {
  const mismatches = patientMismatches(note, patient);
  if (mismatches.length === 0) return [];
  return [
    {
      kind: "patient",
      id: `patient:${patient.token}:${mismatches.join(",")}`,
      title: `Is this visit for ${patient.name}?`,
      detail: `Today's list says ${ageAndGender(patient)}. The conversation says ${mismatches.join(", ")}. If it's someone else, tap "Wrong patient?" above.`,
      quotes: [],
    },
  ];
}

/** The address may ask for a screen that isn't ready, for example after a refresh. */
function currentScreen(requested: Screen, available: Screen[], isBusy: boolean): Screen {
  if (isBusy) return "visit";
  if (available.includes(requested)) return requested;
  return available.at(-1) ?? "home";
}

export function Scribe() {
  const requested = useRequestedScreen();
  const [transcript, setTranscript] = useState("");
  /** Null until something in this visit is recorded. */
  const [unclearWords, setUnclearWords] = useState<string[] | null>(null);
  const [patients, setPatients] = useState(TODAYS_PATIENTS);
  const [chosenToken, setChosenToken] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  /** A new number gives the recorder a clean start, so no audio is carried to the next patient. */
  const [visitNumber, setVisitNumber] = useState(1);
  const [isVoiceBusy, setIsVoiceBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isBusy = isDrafting || isVoiceBusy;

  const patient = loadedPatient(patients, chosenToken);
  const review =
    draft && reviewNote(patient ? withRegisteredAge(draft.note, patient) : draft.note, draft.transcript, unclearWords);
  const allQuestions = [...(draft && patient ? patientQuestions(draft.note, patient) : []), ...(review?.questions ?? [])];
  const openQuestions = allQuestions.filter((question) => !draft?.dismissedIds.includes(question.id));
  const isOutOfDate = draft !== null && draft.transcript !== transcript;
  const approvedAt = isOutOfDate || isBusy ? null : (draft?.approvedAt ?? null);
  const sampleTranscript = patient?.sampleTranscript ?? null;
  const hasTranscript = transcript.trim() !== "";
  const hasVisit = hasTranscript || draft !== null || (isTyping && requested === "visit");

  const available: Screen[] = ["home"];
  if (hasVisit) available.push("visit");
  if (draft) available.push("questions", "prescription");
  if (approvedAt) available.push("print");
  const screen = currentScreen(requested, available, isBusy);
  useScrollToTop(screen);
  const lastChange = draft?.changes.at(-1);
  useLeaveWarning(hasTranscript || draft !== null);
  const isFreshHome = screen === "home" && !hasVisit;

  async function createDraft(text: string) {
    goTo("visit");
    setIsDrafting(true);
    setError(null);
    try {
      const note = await requestNote(text);
      setDraft({ note, transcript: text, dismissedIds: [], hasAnswers: false, isHandwritten: false, approvedAt: null, changes: [] });
      goTo("questions");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setIsDrafting(false);
    }
  }

  function handleTranscribed(speech: Speech, mode: VoiceMode) {
    const text = speech.transcript;
    const addition = mode === "dictation" ? `Doctor's summary: ${text}` : text;
    const combined = transcript.trim() ? `${transcript.trim()}\n\n${addition}` : addition;
    setTranscript(combined);
    goTo("visit");
    setUnclearWords((current) => [...new Set([...(current ?? []), ...speech.unclearWords])]);
    if (!draft?.hasAnswers) void createDraft(combined);
  }

  function openSample(text: string) {
    setTranscript(text);
    void createDraft(text);
  }

  function startTyping() {
    setIsTyping(true);
    goTo("visit");
  }

  /** The backup for a visit that was never recorded, or that the AI couldn't read. */
  function writeByHand() {
    setDraft({
      note: EMPTY_NOTE, transcript, dismissedIds: [], hasAnswers: false, isHandwritten: true, approvedAt: null, changes: [],
    });
    setError(null);
    goTo("prescription");
  }

  function choosePatient(token: number) {
    setChosenToken(token);
    // Approval was for the name that was on the page.
    setDraft((current) => current && { ...current, approvedAt: null });
  }

  /** A finished visit brings up the next patient. An unfinished one keeps the same patient waiting. */
  function closeVisit() {
    if (approvedAt && patient) {
      setPatients((current) => markSeen(current, patient.token));
      setChosenToken(null);
    }
    goTo("home");
    setIsTyping(false);
    setTranscript("");
    setUnclearWords(null);
    setVisitNumber((current) => current + 1);
    setDraft(null);
    setError(null);
  }

  function change(message: string, edit: (draft: Draft) => Partial<Pick<Draft, "note" | "dismissedIds">>) {
    setDraft((current) => {
      if (!current) return current;
      const { note, dismissedIds, changes } = current;
      return {
        ...current,
        ...edit(current),
        hasAnswers: true,
        approvedAt: null,
        changes: [...changes, { note, dismissedIds, screen, message }],
      };
    });
  }

  function editNote(message: string, edit: (note: Note) => Note) {
    change(message, (current) => ({ note: edit(current.note) }));
  }

  function undo() {
    setDraft((current) => {
      const last = current?.changes.at(-1);
      if (!current || !last) return current;
      const { note, dismissedIds } = last;
      return { ...current, note, dismissedIds, approvedAt: null, changes: current.changes.slice(0, -1) };
    });
  }

  function answerMissing(medicineId: string, field: MissingField, answer: string) {
    const isWhenNeeded = field === "frequency" && answer === "Only when needed";
    const target = isWhenNeeded ? "asNeeded" : field;
    editNote(`Saved: ${answer}`, (note) => updateMedicine(note, medicineId, { [target]: enteredByDoctor(answer) }));
  }

  const actions: QuestionActions = {
    onDismiss: (questionId) => change("Noted", ({ dismissedIds }) => ({ dismissedIds: [...dismissedIds, questionId] })),
    onReplace: (medicineId, name) => editNote(`Changed to ${name}`, (note) => replaceMedicine(note, medicineId, name)),
    onCorrectName: (medicineId, name) =>
      editNote(`Name corrected to ${name}`, (note) => correctName(note, medicineId, name)),
    onConfirmName: (medicineId) => editNote("Name confirmed", (note) => confirmName(note, medicineId)),
    onSettle: (target, value) => editNote(`Saved: ${value}`, (note) => settleValue(note, target, value)),
    onRemove: (medicineId) => editNote("Medicine removed", (note) => removeMedicine(note, medicineId)),
    onRemoveFact: (ref) => editNote("Line removed", (note) => removeFact(note, ref)),
    onStopCurrent: (index) => editNote("Marked as stopped", (note) => stopCurrentMedicine(note, index)),
    onAnswer: answerMissing,
  };

  const draftActions: DraftActions = {
    onSave: (ref, value) => editNote(`Saved: ${value}`, (note) => setFact(note, ref, enteredByDoctor(value))),
    onRemove: (ref) => editNote("Line removed", (note) => removeFact(note, ref)),
    onEditMedicine: (id, text) => editNote("Medicine saved", (note) => editMedicine(note, id, text)),
    onRemoveMedicine: (id) => editNote("Medicine removed", (note) => removeMedicine(note, id)),
    onNoAllergies: () => editNote("Saved: no known allergies", recordNoAllergies),
    onAdd: (target, text) => editNote(`Added: ${text}`, (note) => addFact(note, target, text)),
    onAddMedicine: (text) => {
      const id = crypto.randomUUID();
      editNote(`Added: ${text.name.trim()}`, (note) => addMedicine(note, id, text));
    },
  };

  function approve() {
    setDraft((current) => current && { ...current, approvedAt: new Date() });
    goTo("print");
  }


  return (
    <>
      <AppHeader
        current={screen}
        available={available}
        hasVisit={hasVisit}
        isBusy={isBusy}
        questionCount={openQuestions.length}
        isApproved={approvedAt !== null}
        onNewPatient={closeVisit}
      />
      {screen !== "print" && (
        <p className="hidden print:block">Not approved by the doctor, so there is nothing to print.</p>
      )}
      <main
        className={`mx-auto px-4 print:max-w-none print:p-0 ${
          isFreshHome ? "grid max-w-6xl items-start gap-x-14 gap-y-8 pt-10 lg:grid-cols-2 lg:pt-16" : "max-w-2xl space-y-6 overflow-x-clip py-8"
        } ${screen === "print" ? "" : "print:hidden"}`}
      >
        {screen !== "home" && patient && <PatientStrip patient={patient} patients={patients} onChoose={choosePatient} />}
        {isOutOfDate && draft && screen !== "home" && (
          <div className="space-y-2 border-l-4 border-amber-500 bg-white p-4">
            <p>
              The conversation has changed since this prescription was drafted.
              {draft.hasAnswers && " Drafting again clears everything you answered or typed."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={SECONDARY_BUTTON} disabled={isBusy} onClick={() => void createDraft(transcript)}>
                Draft again
              </button>
              <button type="button" className={SECONDARY_BUTTON} disabled={isBusy} onClick={() => setTranscript(draft.transcript)}>
                Undo the change
              </button>
            </div>
          </div>
        )}

        {/* Always mounted, because it holds a recording that is running or not yet sent. */}
        <div className={isFreshHome || (screen === "visit" && !isDrafting) ? "space-y-8" : "hidden"}>
          {isFreshHome && <LoadedPatient patient={patient} />}
          <VoiceInput
            key={visitNumber}
            hasTranscript={hasTranscript}
            isDisabled={isBusy || patient === null}
            onUseSample={sampleTranscript ? () => openSample(sampleTranscript) : null}
            onType={startTyping}
            onWriteByHand={draft ? null : writeByHand}
            onBusyChange={setIsVoiceBusy}
            onTranscribed={handleTranscribed}
          />
        </div>
        {isFreshHome && (
          <>
            <TodaysList
              patients={patients}
              loadedToken={patient?.token ?? null}
              onChoose={choosePatient}
              onAdd={(details) => setPatients((current) => addPatient(current, details))}
            />
            <HomeExample />
          </>
        )}
        {screen === "home" && hasVisit && (
          <div className="space-y-5">
            <h1 className="text-3xl font-bold">You have a visit open</h1>
            <a href="#visit" className={`${PRIMARY_BUTTON} flex items-center justify-center`}>Continue this visit</a>
          </div>
        )}

        {isDrafting && <DraftingSlip />}
        {screen === "visit" && hasVisit && !isDrafting && (
          <>
            <TranscriptInput
              transcript={transcript}
              isDisabled={isBusy}
              isDrafting={isDrafting}
              isCurrent={draft !== null && !isOutOfDate}
              shouldFocus={isTyping}
              error={error}
              onChange={setTranscript}
              onSubmit={() => void createDraft(transcript)}
              onWriteByHand={draft ? null : writeByHand}
            />
            {unclearWords && unclearWords.length > 0 && (
              <p className="text-sm text-stone-700">
                Not heard clearly: {unclearWords.map((word) => `“${word}”`).join(", ")}
              </p>
            )}
          </>
        )}

        {screen === "questions" && (
          <>
            <QuestionList
              questions={openQuestions}
              answeredCount={draft?.changes.filter((item) => item.screen === "questions").length ?? 0}
              actions={actions}
            />
            {openQuestions.length === 0 && (
              <a href="#prescription" className={`${PRIMARY_BUTTON} flex items-center justify-center`}>
                Read the prescription
              </a>
            )}
          </>
        )}

        {screen === "prescription" && draft && review && (
          <>
            <NoteDraft
              note={draft.note}
              mentions={review.mentions}
              transcript={draft.transcript}
              actions={draftActions}
              isHandwritten={draft.isHandwritten}
            />
            <ApprovalBar
              openQuestionCount={openQuestions.length}
              isOutOfDate={isOutOfDate}
              isEmpty={draft.note.medicines.length === 0 && listFacts(draft.note).length === 0}
              isApproved={approvedAt !== null}
              onApprove={approve}
            />
          </>
        )}

        {screen === "print" && draft && approvedAt && patient && (
          <Handover
            note={draft.note}
            date={formatDate(approvedAt)}
            patient={patient}
          />
        )}
      </main>
      {lastChange?.screen === screen && (
        <UndoToast key={draft?.changes.length} message={lastChange.message} onUndo={undo} />
      )}
      <footer
        className={`mx-auto px-4 py-6 text-sm text-stone-800 print:hidden ${isFreshHome ? "relative max-w-6xl" : "max-w-2xl"}`}
      >
        Made-up conversations only, no real patient data. Audio and text are processed by OpenAI and not saved by this app.
      </footer>
    </>
  );
}
