import { z } from "zod";

const STORAGE_KEY = "opd-scribe-clinic-v2";

const clinicDetailsSchema = z.object({
  clinicName: z.string(),
  clinicAddress: z.string(),
  doctorName: z.string(),
  qualification: z.string(),
  registrationNumber: z.string(),
});

export type ClinicDetails = z.infer<typeof clinicDetailsSchema>;

/** Invented, and the registration number says so, because it must never match a real doctor's. */
export const DEMO_CLINIC: ClinicDetails = {
  clinicName: "Demo City Hospital",
  clinicAddress: "General Medicine OPD, Room 2",
  doctorName: "Dr. Ananya Mehta",
  qualification: "MBBS, MD (General Medicine)",
  registrationNumber: "DEMO-12345",
};

/** Only the made-up doctor is signed for. A real name leaves the line empty to sign by hand. */
export function hasDemoSignature(doctorName: string): boolean {
  return doctorName === DEMO_CLINIC.doctorName;
}

/** The doctor's own letterhead, kept in this browser. Patient details are never saved. */
export function loadClinicDetails(): ClinicDetails {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? clinicDetailsSchema.parse(JSON.parse(saved)) : DEMO_CLINIC;
  } catch {
    // Storage may be blocked or hold an older shape. The demo letterhead still works.
    return DEMO_CLINIC;
  }
}

export function saveClinicDetails(details: ClinicDetails): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(details));
  } catch {
    // Private browsing can refuse storage. The details still apply to this visit.
  }
}
