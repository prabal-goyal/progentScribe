import { useState } from "react";
import { loadClinicDetails, saveClinicDetails, type ClinicDetails } from "@/lib/clinic-details";
import type { Note } from "@/lib/note-schema";
import { patientSheet } from "@/lib/patient-sheet";
import { prescriptionText, type VisitDetails } from "@/lib/prescription";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "./button-styles";
import { PatientPage } from "./patient-page";
import { PrescriptionPage } from "./prescription-page";
import { TextField } from "./text-field";

type Page = "prescription" | "hi" | "en";

const PAGES: [Page, string][] = [
  ["prescription", "Prescription"],
  ["hi", "Patient sheet, हिन्दी"],
  ["en", "Patient sheet, English"],
];

const CLINIC_FIELDS: [keyof ClinicDetails, string][] = [
  ["doctorName", "Doctor's name"],
  ["qualification", "Qualification"],
  ["registrationNumber", "Registration number"],
  ["clinicName", "Clinic or hospital"],
  ["clinicAddress", "Address and phone"],
];

export interface PatientLabel {
  patientName: string;
  patientAge: string;
}

interface HandoverProps {
  note: Note;
  /** When the doctor approved, already formatted for print. */
  date: string;
  patient: PatientLabel;
  onPatientChange: (patient: PatientLabel) => void;
}

/** Shown only for an approved note. */
export function Handover({ note, date, patient, onPatientChange }: HandoverProps) {
  const [page, setPage] = useState<Page>("prescription");
  const [clinic, setClinic] = useState(loadClinicDetails);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);
  const visit: VisitDetails = { ...clinic, ...patient, date };
  const sheet = page === "prescription" ? null : patientSheet(note, page);

  function changeClinic(field: keyof ClinicDetails, value: string) {
    const updated = { ...clinic, [field]: value };
    setClinic(updated);
    saveClinicDetails(updated);
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(prescriptionText(note, visit));
      setCopyMessage("Copied. Paste it into your hospital software.");
    } catch {
      setCopyMessage("The browser blocked copying. Select the text of the prescription and copy it.");
    }
  }

  return (
    <section aria-labelledby="handover-heading" className="screen-enter space-y-4">
      <div className="space-y-4 print:hidden">
        <h1 id="handover-heading" className="text-3xl font-bold">Print</h1>
        <div role="group" aria-label="Page to print" className="flex flex-wrap gap-2">
          {PAGES.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={page === key}
              onClick={() => setPage(key)}
              className={SECONDARY_BUTTON}
            >
              {label}
            </button>
          ))}
        </div>
        {sheet && sheet.untranslated.length > 0 && (
          <p className="rounded-md border border-amber-400 bg-amber-50 p-3 text-sm">
            We have no checked Hindi sentence for some lines, so they stay in your own words. Read them before printing:{" "}
            {sheet.untranslated.map((line) => `“${line}”`).join(", ")}
          </p>
        )}
        <details className="bg-white px-4 py-1">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-pen">Patient, doctor and clinic details</summary>
          <p className="text-sm text-stone-700">
            Anything left empty prints as a blank to fill by hand. Doctor and clinic details are remembered in this browser.
          </p>
          <div className="my-3 grid gap-3 sm:grid-cols-2">
            <TextField label="Patient's name (made-up)" value={patient.patientName} onChange={(event) => onPatientChange({ ...patient, patientName: event.target.value })} />
            <TextField label="Age and sex" value={patient.patientAge} onChange={(event) => onPatientChange({ ...patient, patientAge: event.target.value })} />
            {CLINIC_FIELDS.map(([field, label]) => (
              <TextField key={field} label={label} value={clinic[field]} onChange={(event) => changeClinic(field, event.target.value)} />
            ))}
          </div>
        </details>
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" className={PRIMARY_BUTTON} onClick={() => window.print()}>Print</button>
          <button type="button" className={SECONDARY_BUTTON} onClick={() => void copyText()}>Copy as text</button>
        </div>
        <p role="status" className="text-sm">{copyMessage}</p>
      </div>
      <div className="relative bg-white p-5 sm:p-8 print:p-0">
        {/* On screen only. The printed page needs the doctor's own signature. */}
        <p aria-hidden className="stamp pointer-events-none absolute top-4 right-4 -rotate-8 rounded border-4 border-red-800/70 px-3 pt-1 text-xl font-bold text-red-800/70 print:hidden">
          Approved
        </p>
        {sheet && page !== "prescription"
          ? <PatientPage sheet={sheet} language={page} visit={visit} />
          : <PrescriptionPage note={note} visit={visit} />}
      </div>
    </section>
  );
}
