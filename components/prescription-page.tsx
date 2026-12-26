import { hasDemoSignature } from "@/lib/clinic-details";
import type { Note } from "@/lib/note-schema";
import { buildPrescription, type PrescriptionSection, type VisitDetails } from "@/lib/prescription";

function Blank({ label }: { label: string }) {
  return (
    <span className="mr-4 inline-block">
      {label}: <span className="inline-block w-28 border-b border-stone-700">&nbsp;</span>
    </span>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return value ? <span className="mr-4">{label}: <strong>{value}</strong></span> : <Blank label={label} />;
}

function Sections({ sections }: { sections: PrescriptionSection[] }) {
  return (
    <dl className="space-y-1">
      {sections.map(({ title, lines }) => (
        <div key={title} className="grid grid-cols-[7.5rem_1fr] gap-2">
          <dt className="font-semibold">{title}</dt>
          <dd>{lines.join("; ")}</dd>
        </div>
      ))}
    </dl>
  );
}

export function PrescriptionPage({ note, visit }: { note: Note; visit: VisitDetails }) {
  const { findings, medicines, plan } = buildPrescription(note);
  return (
    <article lang="en" className="space-y-4 text-sm">
      <header className="flex flex-wrap justify-between gap-3 border-b-2 border-stone-800 pb-3">
        <div>
          <p className="text-lg font-bold">{visit.doctorName || <Blank label="Doctor" />}</p>
          {visit.qualification && <p>{visit.qualification}</p>}
          <Detail label="Reg. no." value={visit.registrationNumber} />
        </div>
        {(visit.clinicName || visit.clinicAddress) && (
          <div className="sm:text-right">
            <p className="font-semibold">{visit.clinicName}</p>
            <p>{visit.clinicAddress}</p>
          </div>
        )}
      </header>
      <p>
        <Detail label="Patient" value={visit.patientName} />
        <Detail label="Age/sex" value={visit.patientAge} />
        <Detail label="Date" value={visit.date} />
      </p>
      <Sections sections={findings} />
      <section>
        <h2 className="text-2xl font-bold">℞</h2>
        {medicines.length === 0 && <p>None prescribed</p>}
        <ol className="list-decimal space-y-2 pl-5">
          {medicines.map(({ id, name, contents, details, blanks }) => (
            <li key={id} className="break-inside-avoid">
              <p className="text-base font-semibold">
                {name} {contents && <span className="text-sm font-normal">({contents})</span>}
              </p>
              {details && <p>{details}</p>}
              {blanks.map((blank) => <Blank key={blank} label={blank[0].toUpperCase() + blank.slice(1)} />)}
            </li>
          ))}
        </ol>
      </section>
      <Sections sections={plan} />
      <footer className="flex flex-wrap items-end justify-between gap-4 break-inside-avoid pt-6">
        <p className="max-w-56 text-xs text-stone-600">Demo prescription with made-up details. Not valid for buying medicines.</p>
        <div className="w-56 text-center">
          <p aria-hidden className="h-14 -rotate-3 font-signature text-4xl whitespace-nowrap text-pen">
            {hasDemoSignature(visit.doctorName) && visit.doctorName.replace("Dr. ", "")}
          </p>
          <p className="border-t border-stone-800 pt-1">Doctor&apos;s signature</p>
          {visit.doctorName && <p className="font-semibold">{visit.doctorName}</p>}
          {visit.registrationNumber && <p>Reg. no. {visit.registrationNumber}</p>}
        </div>
      </footer>
    </article>
  );
}
