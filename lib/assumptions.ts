export interface AssumptionGroup {
  title: string;
  items: { title: string; text: string }[];
}

/** The same text goes in the submission email, so keep both in step. */
export const ASSUMPTION_GROUPS: AssumptionGroup[] = [
  {
    title: "The doctor and the clinic",
    items: [
      { title: "Who uses it", text: "A general medicine doctor in a busy private hospital OPD, with a phone, tablet or computer that has a microphone, and a printer." },
      { title: "How people talk", text: "Visits are in Hindi, English or Hinglish. Relatives, nurses and phone calls interrupt." },
      { title: "Consent, and a way without recording", text: "The patient has agreed to be recorded. If not, or if the recording or the AI fails, the doctor can dictate afterwards, type, or write the prescription by hand. Any line can be edited or deleted, even after approval, and then it must be approved again." },
      { title: "Reception registers the patient", text: "The doctor never types a name, age, gender or date. The list in the app is a made-up stand-in for the hospital's own list, and you can add your own made-up patient to it. It lives only in your browser and resets when you refresh. The doctor, hospital, registration number and signature are made up too." },
      { title: "One recording, one patient", text: "Each recording is up to 5 minutes." },
    ],
  },
  {
    title: "What the scribe may do",
    items: [
      { title: "It never decides", text: "It may write, organise, ask and warn. It gives no suggested diagnosis, treatment or dose, and no \"safe\" label. It may suggest the spelling of a medicine name it didn't recognise, but the doctor chooses." },
      { title: "A blank is better than a guess", text: "Anything not said is shown as not stated, and the app asks about missing medicine details before the patient leaves." },
      { title: "The doctor approves everything", text: "The doctor checks and approves every prescription. Nothing prints before that." },
      { title: "It interrupts only when it matters", text: "It asks about medicines, doses, allergies, urgent orders, a possible wrong patient, and patients who need extra care (children, pregnancy, breastfeeding, kidney disease). If nobody mentioned the next visit, it asks that last, with a skip button. Smaller doubts are marked on the prescription." },
    ],
  },
  {
    title: "Limits",
    items: [
      { title: "The medicine list isn't complete", text: "Allergy, duplicate and strength checks use a list of about 790 common names and brands. Some combinations couldn't be fully confirmed, and no pharmacist has reviewed the list yet. If an allergy was reported and a medicine isn't in the list, the app asks the doctor to check it." },
      { title: "Medicine names can be misheard", text: "If a recorded name isn't in the list, the app asks the doctor and shows similar-sounding names when it finds any. It never changes a name by itself." },
      { title: "What it doesn't check", text: "Interactions between medicines, or doses for children, pregnancy or kidney disease." },
      { title: "Print and copy, not integration", text: "Hospitals use different software, so the output is a printed page or copied text." },
      { title: "Made-up conversations only", text: "The app doesn't store recordings or notes, but OpenAI processes the audio and text. Real use would need a privacy, legal and clinical review." },
      { title: "Not tested in a real clinic", text: "I tested it with made-up conversations, not with real doctors or patients." },
      { title: "What I'd do next", text: "Test with doctors in a real OPD, with patient consent. Measure how often medicine names and doses are wrong. Replace the medicine list with a licensed one reviewed by a pharmacist." },
    ],
  },
];
