import { missingFields, type MissingField } from "./checks/review";
import { dosesPerDay } from "./frequency";
import type { Evidence, Medicine, Note } from "./note-schema";
import { numbersIn } from "./numbers";
import { amountPhrases, followUpPhrase, NOT_DAILY, patientPhrases, whenNeededPhrases, type Language, type Phrase } from "./patient-phrases";

export interface PatientSheet {
  urgent: string | null;
  medicines: { id: string; name: string; lines: string[] }[];
  /** Medicines the patient already had, with what to do about them. */
  changes: string[];
  tests: string[];
  advice: string[];
  followUp: string | null;
  /** Lines with no fixed sentence, shown in the doctor's own words. */
  untranslated: string[];
}

const ASK_DOCTOR: Record<MissingField | "limit", Phrase> = {
  strength: { en: "Strength: ask the doctor", hi: "कितने mg: डॉक्टर से पूछ लें" },
  amount: { en: "How much each time: ask the doctor", hi: "एक बार में कितनी: डॉक्टर से पूछ लें" },
  frequency: { en: "How often: ask the doctor", hi: "कब लेनी है: डॉक्टर से पूछ लें" },
  duration: { en: "For how long: ask the doctor", hi: "कितने दिन: डॉक्टर से पूछ लें" },
  limit: { en: "Most times in one day: ask the doctor", hi: "एक दिन में ज़्यादा से ज़्यादा कितनी बार: डॉक्टर से पूछ लें" },
};

const EXPLAIN: Phrase = { en: "How to take it: ask the doctor to explain", hi: "कैसे लेनी है: डॉक्टर से समझ लें" };

function isLessThanDaily({ frequency, timing }: Medicine): boolean {
  const doses = [frequency, timing].flatMap((item) => (item ? (dosesPerDay(item.value) ?? []) : []));
  return doses.some((count) => count < 1);
}

const CHANGES: Record<"continue" | "stop" | "change", Phrase> = {
  stop: { en: "STOP taking", hi: "बंद करें" },
  continue: { en: "Keep taking as before", hi: "पहले की तरह लेते रहें" },
  change: { en: "Changed by the doctor. If the new dose is not above, ask", hi: "डॉक्टर ने बदली है। नई खुराक ऊपर न हो तो पूछ लें" },
};

/** A question, or words that run past one sentence, are a conversation and not an instruction. */
const CONVERSATION = /\?|[.!।]\s+\S/;

/**
 * The Hindi sheet repeats what the patient heard. Anything with a number uses
 * the checked value instead, because the spoken words may include a correction.
 */
function spokenWords(item: Evidence): string | null {
  if (item.quote === null || CONVERSATION.test(item.quote)) return null;
  return numbersIn(item.value).size === 0 ? item.quote : null;
}

export function patientSheet(note: Note, language: Language): PatientSheet {
  const untranslated: string[] = [];

  function ownWords(item: Evidence): string {
    if (language === "en") return item.value;
    const words = spokenWords(item) ?? item.value;
    untranslated.push(words);
    return words;
  }

  function instruction(item: Evidence, toPhrases = patientPhrases): string {
    const phrases = toPhrases(item.value);
    return phrases ? phrases.map((phrase) => phrase[language]).join(", ") : ownWords(item);
  }

  function medicineLines(medicine: Medicine): string[] {
    const { asNeeded, amount, frequency, timing, duration, instructions } = medicine;
    const others = [frequency, timing, duration, instructions].filter((item) => item !== null);
    const stated = [
      ...(asNeeded ? [instruction(asNeeded, whenNeededPhrases)] : []),
      ...(amount ? [instruction(amount, amountPhrases)] : []),
      ...others.map((item) => instruction(item)),
    ];
    const gaps = missingFields(medicine).map((field) => {
      const gap = field === "frequency" && asNeeded ? "limit" : field;
      return ASK_DOCTOR[gap][language];
    });
    // The patient may not be able to read an untranslated line, so they are told to ask.
    const isUnreadable = (item: Evidence) => !patientPhrases(item.value) && (item === frequency || spokenWords(item) === null);
    if (language === "hi" && (others.some(isUnreadable) || (amount && !amountPhrases(amount.value)))) gaps.push(EXPLAIN.hi);
    const warnings = isLessThanDaily(medicine) ? [NOT_DAILY[language]] : [];
    return [...new Set([...warnings, ...stated, ...gaps])];
  }

  const followUp = note.followUp && (followUpPhrase(note.followUp.value)?.[language] ?? ownWords(note.followUp));

  return {
    urgent: note.urgentAction && ownWords(note.urgentAction),
    medicines: note.medicines.map((medicine) => ({
      id: medicine.id,
      name: [medicine.name.value, medicine.strength?.value].filter(Boolean).join(" "),
      lines: medicineLines(medicine),
    })),
    changes: note.currentMedicines.flatMap((item) =>
      item.action === "unspecified" ? [] : [`${item.value}: ${CHANGES[item.action][language]}`],
    ),
    tests: note.testsOrdered.map((item) => item.value),
    advice: note.advice.map(ownWords),
    followUp,
    untranslated,
  };
}
