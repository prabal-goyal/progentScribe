import { findDrug, listedDrugNames } from "./drugs";
import { normalise, soundSkeleton } from "./text";

const MAX_SUGGESTIONS = 4;
/** With fewer consonants than this, too many names share a sound, so the spelling must be close too. */
const MIN_SOUNDS = 3;
/** Vowels carry no weight in the sound, so names that share only their consonants are dropped here. */
const MAX_SHARE_OF_LETTERS_APART = 0.5;

/** An English "s" is often heard as "z". Spaces go, because "Pan D" can be heard as "Pandi". */
function soundOf(name: string): string {
  return soundSkeleton(name.replace(/ /g, "")).replace(/j/g, "s").replace(/s+/g, "s");
}

/** The last letters of names such as "Telma H" or "Oflox OZ", which make them a different medicine. */
function shortEnding(name: string): string {
  const words = name.split(" ");
  const last = words[words.length - 1];
  if (words.length > 1 && last.length <= 2) {
    // "Di" is how D sounds, but AM and M are different endings.
    return /^[aeiou]/.test(last) ? last : soundOf(last) || last;
  }
  return /h$/.exec(name)?.[0] ?? "";
}

/** An ending that was heard must be kept. One that wasn't is offered only if it can hide in the name, as in "Pandi". */
function endingsAgree(heard: string, listed: string): boolean {
  const heardEnding = shortEnding(heard);
  const listedEnding = shortEnding(listed);
  return heardEnding === listedEnding || (heardEnding === "" && soundSkeleton(listedEnding) !== "");
}

function lettersApart(first: string, second: string): number {
  let previous = Array.from({ length: second.length + 1 }, (_, index) => index);
  for (let row = 1; row <= first.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= second.length; column += 1) {
      const swap = previous[column - 1] + (first[row - 1] === second[column - 1] ? 0 : 1);
      current.push(Math.min(swap, previous[column] + 1, current[column - 1] + 1));
    }
    previous = current;
  }
  return previous[second.length];
}

function displayName(name: string): string {
  return name
    .split(" ")
    .map((word) => (word.length <= 2 || !/[aeiouy]/.test(word) ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1)))
    .join(" ");
}

/**
 * Listed medicines that sound like a name we don't know, closest spelling first.
 * Only ever offered to the doctor: a similar sound doesn't prove it is the same medicine.
 */
export function similarDrugNames(heard: string): string[] {
  const name = normalise(heard);
  // A known name with an unknown ending is a different medicine, not a misspelling.
  if (findDrug(name)) return [];
  const sound = soundOf(name);
  return listedDrugNames()
    .filter((listed) => soundOf(listed) === sound && endingsAgree(name, listed))
    .map((listed) => ({ listed, distance: lettersApart(name, listed) }))
    .filter(({ listed, distance }) =>
      sound.length >= MIN_SOUNDS
        ? distance <= Math.max(name.length, listed.length) * MAX_SHARE_OF_LETTERS_APART
        : sound !== "" && distance <= 1,
    )
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_SUGGESTIONS)
    .map(({ listed }) => displayName(listed));
}
