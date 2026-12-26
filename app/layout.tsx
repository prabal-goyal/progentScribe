import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Mrs_Saint_Delafield } from "next/font/google";
import "./globals.css";

/** One family drawn for both scripts, so Hindi and English sit together evenly. */
const anek = Anek_Devanagari({
  variable: "--font-anek",
  subsets: ["devanagari", "latin"],
});

/** Only for the made-up doctor's signature, so it isn't loaded before the print screen. */
const signature = Mrs_Saint_Delafield({
  variable: "--font-signature-face",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});

const TITLE = "OPD Scribe: asks before the patient leaves";
const DESCRIPTION =
  "Record a visit in Hindi, English or Hinglish. It writes the prescription, asks about whatever wasn't said, and the doctor approves it. Demo with made-up patients.";

export const metadata: Metadata = {
  metadataBase: new URL("https://opd-scribe.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "OPD Scribe",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "OPD Scribe", title: TITLE, description: DESCRIPTION, url: "/", locale: "en_IN" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  // A demo shared by link. Search visitors could take it for a medical service, and every visit costs money.
  robots: { index: false, follow: false },
  // Phones would otherwise turn registration numbers and doses into call links.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anek.variable} ${signature.variable} antialiased`}>
      <body className="min-h-dvh bg-wall font-sans text-ink print:bg-white">{children}</body>
    </html>
  );
}
