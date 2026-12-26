import { dosesPerDay } from "../frequency";
import { isSingleDose } from "../frequency";
import type { Evidence } from "../note-schema";
import { numbersIn } from "../numbers";
import { containsPhrase, hasDevanagari, normalise, soundSkeleton } from "../text";

function digitsIn(value: string): number[] {
  // Digits inside a name, as in HbA1c or B12, are not measurements.
  return (normalise(value).match(/(?<![\p{L}\d.])\d+(?:\.\d+)?/gu) ?? []).map(Number);
}

const WHOLE_PERIOD = /(?:haft[ea]|mahin[ea]|saal|हफ\u093c?्त[ेा]|महीन[ेा]|साल) (?:bhar|भर)(?: |$)/;
const HOURS = /((?:\S+ ){1,2})(?:ghant|hour|घंट|घण्ट)/g;
const CLOCK_TIME = /(?:^| )(?:baje|o clock|बजे)(?: |$)/;

/** Numbers that are meant but not said as such: "aadha ghanta" is 30 minutes. */
function impliedNumbers(value: string, quote: string): number[] {
  const words = normalise(quote);
  const implied: number[] = [];
  if (WHOLE_PERIOD.test(words)) implied.push(1);
  if (/\bmin/.test(normalise(value))) {
    for (const [, before] of words.matchAll(HOURS)) {
      implied.push(...[...numbersIn(before)].map((hours) => hours * 60));
    }
  }
  if (CLOCK_TIME.test(words)) {
    for (const time of numbersIn(quote)) {
      if (!Number.isInteger(time)) implied.push(Math.floor(time), (time % 1) * 60);
    }
  }
  return implied;
}

/** Returns why a value can't be trusted, or null when the transcript supports it. */
export function evidenceProblem(item: Evidence, transcript: string): string | null {
  if (item.quote === null) return null;
  if (!containsPhrase(transcript, item.quote)) {
    return "These exact words were not found in the conversation.";
  }
  const spoken = new Set([...numbersIn(item.quote), ...impliedNumbers(item.value, item.quote)]);
  const unsupported = digitsIn(item.value).find((number) => !spoken.has(number));
  return unsupported === undefined
    ? null
    : `The number ${unsupported} was not found in the words used as proof.`;
}

export function frequencyProblem(item: Evidence, transcript: string): string | null {
  if (item.quote === null) return null;
  if (!containsPhrase(transcript, item.quote)) return evidenceProblem(item, transcript);
  const drafted = dosesPerDay(item.value);
  const heard = dosesPerDay(item.quote);
  // "Tonight" names one time of day, so it fits a single dose. "Every Sunday" doesn't.
  const fitsSingleDose = isSingleDose(item.value) && (heard === null || heard === 1);
  return drafted === heard || fitsSingleDose
    ? null
    : "The drafted frequency may not match the words used as proof.";
}

const LETTER_NAMES: Record<string, string> = {
  ए: "a", बी: "b", सी: "c", डी: "d", ई: "e", एफ: "f", जी: "g", एच: "h", आई: "i", जे: "j", के: "k", एल: "l",
  एम: "m", एन: "n", ओ: "o", पी: "p", क्यू: "q", आर: "r", एस: "s", टी: "t", यू: "u", वी: "v", एक्स: "x", वाई: "y",
};
const LETTER_NAME = new RegExp(Object.keys(LETTER_NAMES).sort((a, b) => b.length - a.length).join("|"), "g");

/** Letters spelled out in Hindi script: "एलसी" and "एल सी" are both "lc". */
function spelledLetters(quote: string): string[] {
  return normalise(quote)
    .split(" ")
    .map((word) => (word.replace(LETTER_NAME, "") === "" ? word.replace(LETTER_NAME, (name) => LETTER_NAMES[name]) : " "))
    .join("")
    .split(" ")
    .filter(Boolean);
}

/** "Telma H" and "Telma AM" are different medicines, so the letters must match exactly. */
function soundsLike(name: string, quote: string): boolean {
  const [base, ...parts] = normalise(name).split(" ");
  const rest = parts.join(" ").replace(/([a-z])(\d)/g, "$1 $2").split(" ").filter(Boolean);
  const numbers = rest.filter((word) => /^\d/.test(word)).map(Number);
  const isInitials = (word: string) => /^[a-z]+$/.test(word) && (word.length <= 2 || !/[aeiou]/.test(word));
  const initials = rest.filter(isInitials).join("");
  const spoken = [base, ...rest.filter((word) => !isInitials(word) && !/^\d/.test(word))].join(" ");
  // An English "s" is often said as "z", as in "rise".
  const sounds = (text: string) => soundSkeleton(text).replace(/j/g, "s").replace(/s+/g, "s");
  if (!sounds(quote).includes(sounds(spoken))) return false;
  const heardNumbers = numbersIn(quote);
  if (numbers.some((number) => !heardNumbers.has(number))) return false;
  // "Ke" and "ji" are also ordinary words that can follow a name.
  return initials === "" || spelledLetters(quote).some((letters) => [initials, `${initials}k`, `${initials}g`].includes(letters));
}

/**
 * Endings that make a different medicine. "OD" is left out because it means once
 * daily, and "G" because "ji" is a polite word.
 */
const NAME_ENDINGS = new Set(
  "d h m o p am at az ca cl ct cv ds er cr sr xl xr gp lc ln ls mf md mt sp xt dsr trio duo forte".split(" "),
);
/** "Clonazepam at night" is a time, not the brand ending "AT". */
const TIME_AFTER_AT = /^(night|bedtime|noon|midnight|lunch|lunchtime|dinner|dinnertime|breakfast|the|least|first|home)$/;
const ENDING_WORDS: Record<string, string> = { फोर्ट: "forte", फोर्टे: "forte", डुओ: "duo", ट्रायो: "trio", प्लस: "plus" };

function endingAfter(words: string[]): string | null {
  // "Telma 40 H" is said as often as "Telma H 40".
  const rest = /^\d/.test(words[0] ?? "") ? words.slice(/^(mg|एमजी)$/.test(words[1] ?? "") ? 2 : 1) : words;
  const [first = "", second = ""] = rest;
  if (first === "at" && TIME_AFTER_AT.test(second)) return null;
  const word = ENDING_WORDS[first] ?? first;
  // "Dolo plus Cetzine" joins two medicines, but "Dolo plus 650" is one.
  if (word === "plus") return second === "" || /^\d/.test(second) ? word : null;
  const letters = rest.slice(0, 3).map((item) => (/^[a-z]$/.test(item) ? item : (spelledLetters(item)[0] ?? "")));
  const spelled = letters.slice(0, letters.includes("") ? letters.indexOf("") : letters.length);
  for (let length = spelled.length; length > 0; length -= 1) {
    const joined = spelled.slice(0, length).join("");
    if (NAME_ENDINGS.has(joined)) return joined;
  }
  return NAME_ENDINGS.has(word) ? word : null;
}

/** "Telma" drafted when the doctor said "Telma H" is a different medicine. */
export function droppedEndingProblem(item: Evidence, transcript: string): string | null {
  if (item.quote === null) return null;
  const name = normalise(item.value).replace(/ \d.*$/, "");
  const quoted = normalise(item.quote).split(" ");
  const spoken = normalise(transcript).split(" ");
  const nameLength = quoted.findIndex((_, index) => {
    const start = quoted.slice(0, index + 1).join(" ");
    return containsPhrase(start, name) || (hasDevanagari(start) && soundsLike(name, start));
  }) + 1;
  if (nameLength === 0) return null;
  for (let start = 0; start + quoted.length <= spoken.length; start += 1) {
    if (!quoted.every((word, index) => spoken[start + index] === word)) continue;
    const ending = endingAfter(spoken.slice(start + nameLength, start + nameLength + 5));
    if (ending) return `"${ending.toUpperCase()}" was heard after this name. With it, this is a different medicine.`;
  }
  return null;
}

export function nameProblem(item: Evidence, transcript: string): string | null {
  if (item.quote === null) return null;
  if (!containsPhrase(transcript, item.quote)) return evidenceProblem(item, transcript);
  const droppedEnding = droppedEndingProblem(item, transcript);
  if (droppedEnding) return droppedEnding;
  if (containsPhrase(item.quote, item.value)) return null;
  return hasDevanagari(item.quote) && soundsLike(item.value, item.quote) ? null : "The medicine name differs from the words that were heard.";
}
