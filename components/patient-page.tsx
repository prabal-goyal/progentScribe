import type { ReactNode } from "react";
import type { Language, Phrase } from "@/lib/patient-phrases";
import type { PatientSheet } from "@/lib/patient-sheet";
import type { VisitDetails } from "@/lib/prescription";

const HEADINGS = {
  title: { en: "How to take your medicines", hi: "दवा कैसे लें" },
  name: { en: "Name", hi: "नाम" },
  date: { en: "Date", hi: "तारीख" },
  urgent: { en: "Urgent", hi: "ज़रूरी" },
  changes: { en: "Medicines you already had", hi: "पहले से चल रही दवाएं" },
  tests: { en: "Tests to do", hi: "जांच करवाएं" },
  advice: { en: "Doctor's advice", hi: "डॉक्टर की सलाह" },
  followUp: { en: "Next visit", hi: "अगली बार" },
  help: {
    en: "If anything is unclear, ask the doctor before you leave.",
    hi: "कुछ समझ न आए तो जाने से पहले डॉक्टर से पूछ लें।",
  },
} satisfies Record<string, Phrase>;

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Lines({ title, lines }: { title: string; lines: string[] }) {
  if (lines.length === 0) return null;
  return (
    <Block title={title}>
      <ul className="list-disc pl-5">
        {lines.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </Block>
  );
}

export function PatientPage({ sheet, language, visit }: { sheet: PatientSheet; language: Language; visit: VisitDetails }) {
  return (
    <article lang={language} className="space-y-5 text-lg leading-relaxed">
      <header className="border-b-2 border-stone-800 pb-3">
        <h2 className="text-2xl font-bold">{HEADINGS.title[language]}</h2>
        <p className="text-base">
          {visit.patientName && `${HEADINGS.name[language]}: ${visit.patientName} · `}
          {HEADINGS.date[language]}: {visit.date}
        </p>
      </header>
      {sheet.urgent && (
        <p className="border-2 border-red-800 p-3 font-bold text-red-900">
          {HEADINGS.urgent[language]}: {sheet.urgent}
        </p>
      )}
      <ol className="space-y-4">
        {sheet.medicines.map(({ id, name, lines }, index) => (
          <li key={id} className="break-inside-avoid border-b border-stone-300 pb-3">
            <p className="text-xl font-bold" lang="en">{index + 1}. {name}</p>
            <ul className="list-disc pl-6">
              {lines.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </li>
        ))}
      </ol>
      <Lines title={HEADINGS.changes[language]} lines={sheet.changes} />
      <Lines title={HEADINGS.tests[language]} lines={sheet.tests} />
      <Lines title={HEADINGS.advice[language]} lines={sheet.advice} />
      {sheet.followUp && <Block title={HEADINGS.followUp[language]}><p>{sheet.followUp}</p></Block>}
      <p className="border-t border-stone-300 pt-3 text-base">{HEADINGS.help[language]}</p>
    </article>
  );
}
