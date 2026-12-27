import { allergyTargets, findDrug, isEverydayMedicine, listedDrugNames } from "../drugs";
import { dosesPerDay, isSingleDose } from "../frequency";
import { listFacts, type FactRef } from "../facts";
import type { Evidence, Medicine, MedicineField, Note } from "../note-schema";
import { similarDrugNames } from "../similar-drugs";
import { containsPhrase, hasDevanagari, normalise, soundSkeleton } from "../text";
import { droppedEndingProblem, evidenceProblem, frequencyProblem, nameProblem } from "./evidence";

export type MissingField = "strength" | "amount" | "frequency" | "duration";

export type VerifyTarget =
  | { type: "medicine"; medicineId: string; field: MedicineField }
  | { type: "fact"; ref: FactRef };

interface QuestionBase {
  id: string;
  title: string;
  detail: string;
  quotes: string[];
}

export type Question =
  | (QuestionBase & {
      kind: "allergy" | "strength" | "duplicate";
      medicineId: string;
    })
  | (QuestionBase & {
      kind: "name";
      medicineId: string;
      /** Listed medicines that sound like this unknown one. */
      suggestions: string[];
    })
  | (QuestionBase & { kind: "verify"; target: VerifyTarget; value: string; suggestions?: string[] })
  | (QuestionBase & { kind: "note" | "patient" | "followUp" })
  | (QuestionBase & {
      kind: "caution";
      /** Set when the doctor may want to stop a medicine the patient already takes. */
      currentMedicineIndex?: number;
    })
  | (QuestionBase & {
      kind: "missing";
      medicineId: string;
      fields: MissingField[];
      /** For these, "how often" means the most times a day. */
      isAsNeeded: boolean;
      strengths: number[];
      amounts: string[];
    });

export interface Review {
  /** Most serious first. */
  questions: Question[];
  /** Worth knowing, but not worth interrupting for. */
  mentions: string[];
}

function quotesOf(...items: (Evidence | null)[]): string[] {
  return [...new Set(items.flatMap((item) => item?.quote ?? []))];
}

function patientAllergies(note: Note): Note["allergies"] {
  return note.allergies.filter((allergy) => allergy.status === "reported" && allergy.person === "patient");
}

function allergyQuestions(note: Note): Question[] {
  const allergies = patientAllergies(note);
  return note.medicines.flatMap((medicine) => {
    const match = findDrug(medicine.name.value);
    if (!match) return [];
    const contents = [...match.drug.ingredients, ...match.drug.classes];
    return allergies.flatMap((allergy): Question[] => {
      const shared = allergyTargets(allergy.value).find((item) => contents.includes(item));
      if (!shared) return [];
      return [
        {
          kind: "allergy",
          id: `allergy:${medicine.id}:${medicine.name.value}:${allergy.value}`,
          medicineId: medicine.id,
          title: `Possible allergy conflict: ${medicine.name.value}`,
          detail: `A past reaction to ${allergy.value} was reported. ${medicine.name.value} contains ${match.drug.ingredients.join(" and ")} (matched on: ${shared}).`,
          quotes: quotesOf(allergy, allergy.reaction),
        },
      ];
    });
  });
}

/** A medicine the patient already takes can conflict with an allergy just as a new one can. */
function currentAllergyQuestions(note: Note): Question[] {
  return note.currentMedicines.flatMap((item, index): Question[] => {
    // A changed medicine is checked with its new dose, among the prescribed ones.
    if (item.action === "stop" || item.action === "change") return [];
    const drug = findDrug(item.value)?.drug;
    if (!drug) return [];
    const contents = [...drug.ingredients, ...drug.classes];
    return patientAllergies(note).flatMap((allergy): Question[] => {
      const shared = allergyTargets(allergy.value).find((target) => contents.includes(target));
      if (!shared) return [];
      return [
        {
          kind: "caution",
          id: `allergy-current:${index}:${item.value}:${allergy.value}`,
          currentMedicineIndex: index,
          title: `Possible allergy conflict: ${item.value}, already taking`,
          detail: `A past reaction to ${allergy.value} was reported. ${item.value} contains ${drug.ingredients.join(" and ")} (matched on: ${shared}). Should the patient go on taking it?`,
          quotes: quotesOf(item, allergy),
        },
      ];
    });
  });
}

/** Medicines the doctor told the patient to keep taking are the doctor's order too. */
function orderedNames(note: Note): string[] {
  const continued = note.currentMedicines.filter((item) => item.identified && item.action === "continue");
  return [...note.medicines.map((medicine) => medicine.name.value), ...continued.map((item) => item.value)];
}

/** Silence would look like "safe", so a medicine whose contents we don't know is always raised. */
function unknownContentsQuestions(note: Note): Question[] {
  const unknown = orderedNames(note).filter((name) => !findDrug(name)?.exact);
  // Allergies outside our list get their own question, which already covers every medicine.
  const allergies = patientAllergies(note)
    .map((allergy) => ({ allergy, targets: allergyTargets(allergy.value) }))
    .filter(({ targets }) => targets.length > 0);
  const names = unknown.filter((name) => {
    const drug = findDrug(name)?.drug;
    const contents = drug ? [...drug.ingredients, ...drug.classes] : [];
    return allergies.some(({ targets }) => !targets.some((target) => contents.includes(target)));
  });
  if (names.length === 0) return [];
  const reactions = allergies.map(({ allergy }) => allergy.value).join(" and ");
  return [
    {
      kind: "caution",
      id: `allergy-contents:${reactions}:${names.join(",")}`,
      title: `Allergy check needed: ${names.join(", ")}`,
      detail: `A past reaction to ${reactions} was reported. We don't have the full contents of ${names.join(" or ")} in our list, so please check before prescribing.`,
      quotes: quotesOf(...allergies.map(({ allergy }) => allergy)),
    },
  ];
}

function uncheckableAllergyQuestions(note: Note): Question[] {
  if (orderedNames(note).length === 0) return [];
  return patientAllergies(note)
    // A disputed one is confirmed first, so it isn't asked about twice at once.
    .filter((allergy) => allergyTargets(allergy.value).length === 0 && !(allergy.disputed && allergy.quote !== null))
    .map((allergy) => ({
      kind: "note",
      id: `allergy-unchecked:${allergy.value}`,
      title: `Allergy we can't check: ${allergy.value}`,
      detail: "It isn't in our list, so please check it against the medicines yourself.",
      quotes: quotesOf(allergy),
    }));
}

const CARE_GROUP_TITLES: Record<Note["careGroups"][number]["group"], string> = {
  child: "This patient is a child",
  pregnant: "This patient is pregnant",
  breastfeeding: "This patient is breastfeeding",
  "kidney disease": "This patient has kidney disease",
};

function careGroupQuestions(note: Note): Question[] {
  if (note.medicines.length === 0) return [];
  return note.careGroups.map((item) => ({
    kind: "caution",
    // Names are part of the id, so changing a medicine asks again.
    id: `caution:${item.group}:${note.medicines.map((medicine) => medicine.name.value).join(",")}`,
    title: CARE_GROUP_TITLES[item.group],
    detail: "This app does not check whether the medicines or doses are suitable. Please check each one yourself.",
    quotes: quotesOf(item),
  }));
}

function nameQuestions(note: Note, transcript: string): Question[] {
  return note.medicines.flatMap((medicine): Question[] => {
    const problem =
      nameProblem(medicine.name, transcript) ??
      (medicine.nameUncertain ? "The name may have been misheard." : null);
    if (!problem) return [];
    return [
      {
        kind: "name",
        id: `name:${medicine.id}:${medicine.name.value}`,
        medicineId: medicine.id,
        title: `Is the medicine name "${medicine.name.value}" right?`,
        detail: problem,
        quotes: quotesOf(medicine.name),
        suggestions: similarDrugNames(medicine.name.value),
      },
    ];
  });
}

/** A mistake here changes what the patient takes. Other lines are marked on the prescription instead. */
const DOSE_FIELDS: readonly MedicineField[] = ["strength", "amount", "frequency", "duration", "instructions"];
const CRITICAL_FACTS: readonly FactRef["section"][] = ["allergies", "currentMedicines", "urgentAction"];

/** When the schedule isn't one we can count, there is nothing to compare, so it is only marked. */
function doseProblem(field: MedicineField, item: Evidence, transcript: string): string | null {
  if (field !== "frequency") return evidenceProblem(item, transcript);
  const wasSaid = item.quote === null || containsPhrase(transcript, item.quote);
  return wasSaid && dosesPerDay(item.value) === null ? null : frequencyProblem(item, transcript);
}

function currentNameQuestions(note: Note, transcript: string): Question[] {
  return note.currentMedicines.flatMap((item, index): Question[] => {
    const problem = item.identified ? droppedEndingProblem(item, transcript) : null;
    if (!problem) return [];
    return [
      {
        kind: "verify",
        id: `current-name:${index}:${item.value}`,
        target: { type: "fact", ref: { section: "currentMedicines", index, detail: null } },
        value: item.value,
        title: `Already taking: is "${item.value}" right?`,
        detail: problem,
        quotes: quotesOf(item),
      },
    ];
  });
}

function medicineDetailQuestions(note: Note, transcript: string): Question[] {
  return note.medicines.flatMap((medicine) =>
    DOSE_FIELDS.flatMap((field): Question[] => {
      const item = medicine[field];
      if (!item) return [];
      const problem = doseProblem(field, item, transcript);
      if (!problem) return [];
      return [
        {
          kind: "verify",
          id: `verify:${medicine.id}:${field}:${item.value}`,
          target: { type: "medicine", medicineId: medicine.id, field },
          value: item.value,
          title: `${medicine.name.value}: is the ${field} "${item.value}" right?`,
          detail: problem,
          quotes: quotesOf(item),
        },
      ];
    }),
  );
}

function factQuestions(note: Note, transcript: string): Question[] {
  return listFacts(note).flatMap(({ ref, label, item }): Question[] => {
    if (!CRITICAL_FACTS.includes(ref.section)) return [];
    const problem = evidenceProblem(item, transcript);
    if (!problem) return [];
    return [
      {
        kind: "verify",
        id: `verify:${Object.values(ref).join(":")}:${item.value}`,
        target: { type: "fact", ref },
        value: item.value,
        title: `${label}: is "${item.value}" right?`,
        detail: problem,
        quotes: quotesOf(item),
      },
    ];
  });
}

function strengthInMg(strength: string): number | null {
  const match = strength.toLowerCase().match(/^\s*(\d+(?:\.\d+)?)\s*(mg|g|gm)?\s*$/);
  if (!match) return null;
  return Number(match[1]) * (match[2]?.startsWith("g") ? 1000 : 1);
}

function strengthQuestions(note: Note): Question[] {
  return note.medicines.flatMap((medicine): Question[] => {
    const match = findDrug(medicine.name.value);
    if (!medicine.strength || !match?.exact || match.drug.strengths.length === 0) return [];
    const strength = strengthInMg(medicine.strength.value);
    if (strength === null || match.drug.strengths.includes(strength)) return [];
    return [
      {
        kind: "strength",
        id: `strength:${medicine.id}:${medicine.name.value}:${medicine.strength.value}`,
        medicineId: medicine.id,
        title: `${medicine.name.value} ${medicine.strength.value}: unusual strength`,
        detail: `Our list has ${match.drug.strengths.join(", ")} mg. Please confirm.`,
        quotes: quotesOf(medicine.strength),
      },
    ];
  });
}

function duplicateQuestions(note: Note): Question[] {
  const active = [
    ...note.currentMedicines
      .filter((item) => item.action !== "stop" && item.action !== "change")
      .map((item) => ({ id: null, name: item })),
    ...note.medicines.map((item) => ({ id: item.id, name: item.name })),
  ];
  return active.flatMap((later, index) =>
    active.slice(0, index).flatMap((earlier): Question[] => {
      if (later.id === null) return [];
      const ingredients = findDrug(earlier.name.value)?.drug.ingredients ?? [];
      const shared = findDrug(later.name.value)?.drug.ingredients.find((item) =>
        ingredients.includes(item),
      );
      if (!shared) return [];
      return [
        {
          kind: "duplicate",
          id: `duplicate:${earlier.name.value}:${later.name.value}:${later.id}`,
          medicineId: later.id,
          title: `${earlier.name.value} and ${later.name.value} both contain ${shared}`,
          detail: earlier.id === null
            ? `The patient already takes ${earlier.name.value}.`
            : "Both are on this prescription.",
          quotes: quotesOf(earlier.name, later.name),
        },
      ];
    }),
  );
}

const APPLIED_FORMS = /\b(cream|ointment|gel|lotion|powder|shampoo|soap)\b/i;

/** Eye, ear and nose drops are ordered by the drop, not by strength. */
const LOCAL_FORM = /\b(eye|ear|nose|nasal|ophthalmic|otic)\b/i;
const PUT_IN_PLACE = /\b(?:in|into)\b.*\b(?:eyes?|ears?|nose|nostrils?)\b/i;
const LIQUIDS = /\b(syrup|syp|suspension|linctus|tonic)\b/i;
const INHALERS = /\b(inhaler|rotacaps?|puffs?)\b/i;

function describedForm(medicine: Medicine): string {
  return `${medicine.form?.value ?? ""} ${medicine.name.value}`;
}

function isLocalDrops(medicine: Medicine): boolean {
  const form = describedForm(medicine);
  const { amount, timing, instructions } = medicine;
  const directions = [amount, timing, instructions].map((item) => item?.value ?? "").join(" ");
  return LOCAL_FORM.test(form) || (/\bdrops?\b/i.test(`${form} ${directions}`) && PUT_IN_PLACE.test(directions));
}

/** Typical answers for medicines where "how much each time" is a real question. */
function amountChoices(medicine: Medicine): string[] {
  const form = describedForm(medicine);
  if (LIQUIDS.test(form)) return ["2.5 ml", "5 ml", "10 ml", "15 ml"];
  return INHALERS.test(form) ? ["1 puff", "2 puffs"] : [];
}

function strengthMatters(medicine: Medicine): boolean {
  const form = describedForm(medicine);
  if (APPLIED_FORMS.test(form) || isLocalDrops(medicine)) return false;
  const match = findDrug(medicine.name.value);
  if (match?.exact) return match.drug.strengths.length > 1;
  // Most syrup brands come in one strength, so the amount is what decides the dose.
  return !LIQUIDS.test(form);
}

export function missingFields(medicine: Medicine): MissingField[] {
  const singleDose = [medicine.frequency, medicine.timing, medicine.duration].some(
    (item) => item !== null && isSingleDose(item.value),
  );
  // "Every morning" already says how often, even when it was filed under timing.
  const timingSaysHowOften = medicine.timing !== null && dosesPerDay(medicine.timing.value) !== null;
  const fields: MissingField[] = [];
  if (!medicine.strength && strengthMatters(medicine)) fields.push("strength");
  if (!medicine.amount && amountChoices(medicine).length > 0) fields.push("amount");
  if (!medicine.frequency && !timingSaysHowOften && !singleDose) fields.push("frequency");
  if (!medicine.duration && !medicine.asNeeded && !singleDose) fields.push("duration");
  return fields;
}

export function describeMissing(medicine: Medicine): string | null {
  const names = missingFields(medicine).map((field) =>
    field === "frequency" && medicine.asNeeded ? "daily limit" : field,
  );
  return names.length > 0 ? `Not stated: ${names.join(", ")}` : null;
}

function missingQuestions(note: Note): Question[] {
  return note.medicines.flatMap((medicine): Question[] => {
    const fields = missingFields(medicine);
    if (fields.length === 0) return [];
    return [
      {
        kind: "missing",
        id: `missing:${medicine.id}:${medicine.name.value}`,
        medicineId: medicine.id,
        title: [medicine.name.value, medicine.strength?.value].filter(Boolean).join(" "),
        detail: `${describeMissing(medicine)}.`,
        quotes: quotesOf(medicine.name),
        fields,
        isAsNeeded: medicine.asNeeded !== null,
        strengths: listedStrengths(medicine),
        amounts: amountChoices(medicine),
      },
    ];
  });
}

/** The most common gap in Indian prescriptions. Someone sent to emergency care has no OPD visit to plan. */
function followUpQuestions(note: Note): Question[] {
  const hasPlan = note.medicines.length > 0 || note.testsOrdered.length > 0;
  if (note.followUp || note.urgentAction || !hasPlan) return [];
  return [
    {
      kind: "followUp",
      id: "follow-up",
      title: "When should the patient come back?",
      detail: "Follow-up was not stated.",
      quotes: [],
    },
  ];
}

function listedStrengths(medicine: Medicine): number[] {
  const found = findDrug(medicine.name.value);
  return found?.exact ? found.drug.strengths : [];
}

function unnamedMedicineQuestions(note: Note): Question[] {
  return note.currentMedicines
    .filter((item) => !item.identified && item.action !== "unspecified")
    .map((item) => ({
      kind: "note",
      id: `unnamed:${item.action}:${item.value}`,
      title: `Which medicine should the patient ${item.action}?`,
      detail: "It was mentioned, but not by name.",
      quotes: quotesOf(item),
    }));
}

/** Shorter names sound like too many ordinary words to match in Hindi script. */
const MIN_SOUNDS_TO_MATCH = 4;

function unrecordedMedicines(note: Note, transcript: string): string[] {
  const recordedItems = [
    ...note.medicines.map((item) => item.name),
    ...note.currentMedicines,
    ...note.allergies,
  ];
  const recorded = recordedItems.map((item) => item.value).join(" | ");
  const quoted = recordedItems.map((item) => item.quote ?? "").join(" | ");
  const spokenSounds = new Set(
    normalise(transcript).split(" ").filter(hasDevanagari).map(soundSkeleton),
  );
  return listedDrugNames().filter((name) => {
    if (name.length < 4 || containsPhrase(recorded, name) || containsPhrase(quoted, name)) return false;
    const sounds = soundSkeleton(name);
    return (
      containsPhrase(transcript, name) ||
      (sounds.length >= MIN_SOUNDS_TO_MATCH && spokenSounds.has(sounds))
    );
  });
}

function mentionsFor(note: Note, transcript: string): string[] {
  const mentions: string[] = [];
  if (!note.followUp) mentions.push("Follow-up not stated");
  if (note.diagnoses.length === 0) mentions.push("Diagnosis not stated");
  if (note.examination.length === 0) mentions.push("Examination not recorded");
  if (note.allergies.length === 0) mentions.push("Allergies not asked");
  for (const item of note.currentMedicines) {
    if (!item.identified && item.action === "unspecified") {
      mentions.push(`Current medicine not named: ${item.value}`);
    }
  }

  for (const name of unrecordedMedicines(note, transcript)) {
    mentions.push(`"${name}" was mentioned but is not in the draft`);
  }
  return mentions;
}

/**
 * Proof only shows a word is in the text, not that it was heard correctly or
 * that everyone agreed on it.
 */
function confirmAllergyQuestions(note: Note, isFromRecording: boolean): Question[] {
  return note.allergies.flatMap((allergy, index): Question[] => {
    if (allergy.quote === null || allergy.status !== "reported" || allergy.person !== "patient") return [];
    if (!allergy.disputed && !isFromRecording) return [];
    return [
      {
        kind: "verify",
        id: `confirm-allergy:${index}:${allergy.value}`,
        target: { type: "fact", ref: { section: "allergies", index, detail: null } },
        value: allergy.value,
        title: allergy.disputed
          ? `Allergy not certain: "${allergy.value}". Is that right?`
          : `Allergy heard: "${allergy.value}". Is that right?`,
        detail: allergy.disputed
          ? "People were unsure or disagreed about this. Please confirm it with the patient."
          : "Similar names can be misheard, so please confirm it with the patient.",
        quotes: quotesOf(allergy),
      },
    ];
  });
}

/**
 * A misheard name can be another real medicine, spoken clearly as far as the
 * speech model knows. So anything but an everyday medicine is confirmed.
 */
function hearingProblem(name: Evidence, unclearWords: string[]): string | null {
  const { quote } = name;
  if (quote === null) return null;
  if (unclearWords.some((word) => containsPhrase(quote, word))) {
    return "This part of the recording was not clear.";
  }
  if (isEverydayMedicine(name.value)) return null;
  return findDrug(name.value)?.exact
    ? "Medicine names can sound alike, so please confirm it."
    : "It isn't in our list, so it may have been misheard.";
}

function heardMedicineQuestions(note: Note, transcript: string, unclearWords: string[]): Question[] {
  return note.medicines.flatMap((medicine): Question[] => {
    const alreadyAsked = medicine.nameUncertain || nameProblem(medicine.name, transcript) !== null;
    const problem = hearingProblem(medicine.name, unclearWords);
    if (alreadyAsked || !problem) return [];
    return [
      {
        kind: "name",
        id: `heard-name:${medicine.id}:${medicine.name.value}`,
        medicineId: medicine.id,
        title: `Medicine heard: "${medicine.name.value}". Is that right?`,
        detail: problem,
        quotes: quotesOf(medicine.name),
        suggestions: similarDrugNames(medicine.name.value),
      },
    ];
  });
}

/** Stopping or changing the wrong medicine is as harmful as prescribing it. */
function heardChangeQuestions(note: Note, transcript: string, unclearWords: string[]): Question[] {
  return note.currentMedicines.flatMap((item, index): Question[] => {
    if (!item.identified || (item.action !== "stop" && item.action !== "change")) return [];
    const problem = hearingProblem(item, unclearWords);
    if (!problem || droppedEndingProblem(item, transcript)) return [];
    return [
      {
        kind: "verify",
        id: `heard-change:${index}:${item.value}`,
        target: { type: "fact", ref: { section: "currentMedicines", index, detail: null } },
        value: item.value,
        title: `Medicine to ${item.action}: "${item.value}". Is that right?`,
        detail: problem,
        quotes: quotesOf(item),
        suggestions: similarDrugNames(item.value),
      },
    ];
  });
}

/** Pass the unclear words only when the conversation came from a recording. */
export function reviewNote(note: Note, transcript: string, unclearWords: string[] | null = null): Review {
  return {
    questions: [
      ...allergyQuestions(note),
      ...currentAllergyQuestions(note),
      // Which allergy it was comes first, so the medicines are checked only once.
      ...confirmAllergyQuestions(note, unclearWords !== null),
      ...unknownContentsQuestions(note),
      ...uncheckableAllergyQuestions(note),
      ...careGroupQuestions(note),
      ...nameQuestions(note, transcript),
      ...currentNameQuestions(note, transcript),
      ...(unclearWords ? heardMedicineQuestions(note, transcript, unclearWords) : []),
      ...(unclearWords ? heardChangeQuestions(note, transcript, unclearWords) : []),
      ...medicineDetailQuestions(note, transcript),
      ...strengthQuestions(note),
      ...duplicateQuestions(note),
      ...unnamedMedicineQuestions(note),
      ...factQuestions(note, transcript),
      ...missingQuestions(note),
      ...followUpQuestions(note),
    ],
    mentions: mentionsFor(note, transcript),
  };
}
