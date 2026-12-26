import { z } from "zod";

const STORAGE_KEY = "opd-scribe-clinic";

const clinicDetailsSchema = z.object({
  clinicName: z.string(),
  clinicAddress: z.string(),
  doctorName: z.string(),
  qualification: z.string(),
  registrationNumber: z.string(),
});

export type ClinicDetails = z.infer<typeof clinicDetailsSchema>;

const EMPTY: ClinicDetails = {
  clinicName: "", clinicAddress: "", doctorName: "", qualification: "", registrationNumber: "",
};

/** The doctor's own letterhead, kept in this browser. Patient details are never saved. */
export function loadClinicDetails(): ClinicDetails {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? clinicDetailsSchema.parse(JSON.parse(saved)) : EMPTY;
  } catch {
    // Storage may be blocked or hold an older shape. An empty letterhead still works.
    return EMPTY;
  }
}

export function saveClinicDetails(details: ClinicDetails): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(details));
  } catch {
    // Private browsing can refuse storage. The details still apply to this visit.
  }
}
