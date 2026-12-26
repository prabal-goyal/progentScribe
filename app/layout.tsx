import type { Metadata } from "next";
import { Anek_Devanagari } from "next/font/google";
import "./globals.css";

/** One family drawn for both scripts, so Hindi and English sit together evenly. */
const anek = Anek_Devanagari({
  variable: "--font-anek",
  subsets: ["devanagari", "latin"],
});

export const metadata: Metadata = {
  title: "OPD Scribe",
  description: "Drafts the prescription from the visit, then asks about what wasn't said.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anek.variable} antialiased`}>
      <body className="min-h-dvh bg-wall font-sans text-ink print:bg-white">{children}</body>
    </html>
  );
}
