import { missingFields } from "./checks/review";
import { findDrug } from "./drugs";
import type { Evidence, Medicine, Note } from "./note-schema";
import { normalise } from "./text";

export interface PrescriptionSection {
  title: string;
  lines: string[];
}

export interface PrescriptionMedicine {
  id: string;
  name: string;
  /** Known contents of a listed brand. Null when unknown or already in the name. */
  contents: string | null;
  details: string;
  /** Left blank on paper so the doctor can see and fill them. */
  blanks: string[];
}

export interface Prescription {
  findings: PrescriptionSection[];
  medicines: PrescriptionMedicine[];
  plan: PrescriptionSection[];
}

export interface VisitDetails {
  clinicName: string;
  clinicAddress: string;
  doctorName: string;
  qualification: string;
  registrationNumber: string;
  patientName: string;
  patientAge: string;
  date: string;
}

const withDetail = (item: Evidence, detail: Evidence | null) =>
  detail ? `${item.value}, ${detail.value}` : item.value;
const values = (items: Evidence[]) => items.map((item) => item.value);

function allergyLine({ status, person, value, reaction }: Note["allergies"][number]): string {
  if (status === "denied") return `Denied: ${value}`;
  const relative = person === "other" ? ", in a relative, not the patient" : "";
  return `${value}${reaction ? ` (${reaction.value})` : ""}${relative}`;
}

function medicineEntry(medicine: Medicine): PrescriptionMedicine {
  const { name, strength, form, amount, frequency, asNeeded, timing, duration, instructions } = medicine;
  const match = findDrug(name.value);
  const contents = match?.exact ? match.drug.ingredients : [];
  const nameSaysContents = contents.every((item) => normalise(name.value).includes(item));
  return {
    id: medicine.id,
    name: [name.value, strength?.value].filter(Boolean).join(" "),
    contents: nameSaysContents ? null : contents.join(" + "),
    details: [form, amount, frequency, asNeeded, timing, duration, instructions]
      .flatMap((item) => item?.value ?? [])
      .join(" · "),
    blanks: missingFields(medicine).map((field) =>
      field === "frequency" && asNeeded ? "daily limit" : field,
    ),
  };
}

const hasLines = (section: PrescriptionSection) => section.lines.length > 0;

export function buildPrescription(note: Note): Prescription {
  return {
    findings: [
      { title: "Urgent", lines: note.urgentAction ? [note.urgentAction.value] : [] },
      { title: "Allergies", lines: note.allergies.length > 0 ? note.allergies.map(allergyLine) : ["Not asked"] },
      { title: "Patient", lines: values(note.patientDetails) },
      {
        title: "Symptoms",
        lines: note.symptoms.map((item) => `${item.status === "absent" ? "No " : ""}${withDetail(item, item.duration)}`),
      },
      { title: "History", lines: values(note.history) },
      { title: "Family history", lines: values(note.familyHistory) },
      {
        title: "Already taking",
        lines: note.currentMedicines.map(
          (item) => `${withDetail(item, item.details)}${item.action === "unspecified" ? "" : ` (${item.action})`}`,
        ),
      },
      { title: "Vitals", lines: values(note.vitals) },
      { title: "Examination", lines: values(note.examination) },
      { title: "Test results", lines: values(note.testResults) },
      {
        title: "Diagnosis",
        lines: note.diagnoses.map((item) => `${item.value}${item.certainty === "suspected" ? " (suspected)" : ""}`),
      },
    ].filter(hasLines),
    medicines: note.medicines.map(medicineEntry),
    plan: [
      { title: "Tests to do", lines: values(note.testsOrdered) },
      { title: "Advice", lines: values(note.advice) },
      { title: "Follow-up", lines: note.followUp ? [note.followUp.value] : [] },
    ].filter(hasLines),
  };
}

export function prescriptionText(note: Note, visit: VisitDetails): string {
  const { findings, medicines, plan } = buildPrescription(note);
  const section = ({ title, lines }: PrescriptionSection) => `${title}: ${lines.join("; ")}`;
  const medicineLines = medicines.map(({ name, contents, details, blanks }, index) =>
    [
      `${index + 1}. ${name}${contents ? ` (${contents})` : ""}`,
      details && `   ${details}`,
      blanks.length > 0 && `   Not stated: ${blanks.join(", ")}`,
    ].filter(Boolean).join("\n"),
  );
  const doctor = [visit.doctorName, visit.qualification, visit.registrationNumber && `Reg. no. ${visit.registrationNumber}`]
    .filter(Boolean)
    .join(", ");
  return [
    [`Date: ${visit.date}`, visit.patientName && `Patient: ${visit.patientName}`, visit.patientAge && `Age/sex: ${visit.patientAge}`]
      .filter(Boolean)
      .join("\n"),
    findings.map(section).join("\n"),
    ["Medicines:", ...(medicineLines.length > 0 ? medicineLines : ["None prescribed"])].join("\n"),
    plan.map(section).join("\n"),
    doctor,
  ].filter(Boolean).join("\n\n");
}
