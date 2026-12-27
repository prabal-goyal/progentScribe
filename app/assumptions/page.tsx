import type { Metadata } from "next";
import Link from "next/link";
import { PRIMARY_BUTTON } from "@/components/button-styles";
import { ASSUMPTION_GROUPS } from "@/lib/assumptions";

const TITLE = "Assumptions behind OPD Scribe";
const DESCRIPTION = "Who it is for, what it may do, and where it stops.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/assumptions" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/assumptions" },
};

/** Where each group's numbering starts, so the list counts straight through. */
function firstNumber(groupIndex: number): number {
  return ASSUMPTION_GROUPS.slice(0, groupIndex).reduce((total, group) => total + group.items.length, 1);
}

export default function AssumptionsPage() {
  return (
    <>
      <header className="bg-white print:hidden">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center px-4 py-2">
          <Link href="/" className="py-2 text-xl font-bold text-pen">OPD Scribe</Link>
        </div>
      </header>

      <main className="[print-color-adjust:exact]">
        <div className="mx-auto max-w-5xl px-4 pt-12 pb-10 sm:pt-20 sm:pb-14 print:p-0 print:pb-6">
          <h1 className="max-w-3xl text-5xl leading-[1.05] font-bold tracking-tight text-balance sm:text-6xl print:text-4xl">
            What I assumed, and where the app <span className="highlight inline-block px-2 pt-[0.12em] leading-[0.95]">stops</span>
          </h1>
          <p className="mt-5 max-w-xl text-xl print:mt-2 print:text-base">
            OPD Scribe writes the prescription and asks before the patient leaves. These are the assumptions behind it.
          </p>
          <p className="hidden print:block">
            Try it: <a href="https://opd-scribe.vercel.app" className="font-semibold text-pen">https://opd-scribe.vercel.app</a>
          </p>
        </div>

        <div className="border-t-4 border-wall-line bg-wall-paint py-10 sm:py-14 print:border-t-0 print:bg-white print:py-0">
          <div className="mx-auto max-w-5xl space-y-8 px-4 print:space-y-5 print:p-0">
            {ASSUMPTION_GROUPS.map((group, index) => (
              <section
                key={group.title}
                aria-labelledby={`group-${index}`}
                className="grid gap-x-10 gap-y-6 bg-white p-6 sm:p-10 md:grid-cols-[14rem_1fr] print:block print:border-t-4 print:border-wall-line print:p-0 print:pt-3"
              >
                <h2 id={`group-${index}`} className="text-3xl leading-tight font-bold text-balance print:mb-2 print:break-after-avoid print:text-xl">
                  {group.title}
                </h2>
                <ol start={firstNumber(index)} className="space-y-6 print:space-y-2.5">
                  {group.items.map((item, position) => (
                    <li key={item.title} className="grid grid-cols-[2.25rem_1fr] break-inside-avoid">
                      <span aria-hidden className="text-xl font-bold text-pen tabular-nums print:text-base">{firstNumber(index) + position}</span>
                      <div>
                        <h3 className="text-xl font-semibold print:text-base">{item.title}</h3>
                        <p className="mt-0.5 max-w-prose text-lg text-stone-800 print:max-w-none print:text-sm">{item.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
            <Link href="/" className={`${PRIMARY_BUTTON} flex min-h-14 items-center justify-center text-lg sm:w-fit sm:px-10 print:hidden`}>
              Try the scribe
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
