import { normalise } from "./text";

export type Language = "hi" | "en";
export type Phrase = Record<Language, string>;

const COUNT_WORDS: Record<string, string> = {
  half: "½", one: "1", two: "2", three: "3", four: "4", five: "5",
  six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  once: "1", twice: "2", thrice: "3",
};
const N = "(\\d+(?:\\.\\d+)?|half|one|two|three|four|five|six|seven|eight|nine|ten)";
const TIMES = `(?:(once|twice|thrice)|${N} times?)`;
const A_DAY = "(?:a day|per day|in a day|in one day|daily|every day)";
const LIMIT = "(?:up to|at most|no more than|not more than|maximum of|maximum|max)";

const count = (word: string) => COUNT_WORDS[word] ?? word;
const plural = (amount: string, noun: string) => (amount === "1" || amount === "½" ? noun : `${noun}s`);

const DAY_PARTS: Record<string, Phrase> = {
  morning: { en: "in the morning", hi: "सुबह" },
  afternoon: { en: "in the afternoon", hi: "दोपहर को" },
  evening: { en: "in the evening", hi: "शाम को" },
  night: { en: "at night", hi: "रात को" },
  bedtime: { en: "at bedtime", hi: "सोते समय" },
};
const DAY_PART = `(${Object.keys(DAY_PARTS).join("|")})`;

const MEALS: Record<string, Phrase> = {
  food: { en: "food", hi: "खाने" },
  meals: { en: "food", hi: "खाने" },
  meal: { en: "food", hi: "खाने" },
  eating: { en: "food", hi: "खाने" },
  breakfast: { en: "breakfast", hi: "नाश्ते" },
  lunch: { en: "lunch", hi: "दोपहर के खाने" },
  dinner: { en: "dinner", hi: "रात के खाने" },
};
const MEAL = `(${Object.keys(MEALS).join("|")})`;
const MEAL_SIDE: Record<string, string> = { before: "से पहले", after: "के बाद", with: "के साथ" };

const UNITS: Record<string, string> = {
  tablet: "गोली", capsule: "कैप्सूल", teaspoon: "छोटा चम्मच", ml: "ml",
  drop: "बूंद", puff: "पफ", sachet: "पाउच", unit: "यूनिट",
};
const UNIT = `(${Object.keys(UNITS).join("|")})s?`;

const PERIODS: Record<string, string> = { day: "दिन", night: "रात", week: "हफ्ते", month: "महीने" };
const PERIOD = `(${Object.keys(PERIODS).join("|")})s?`;

const COMPLAINTS: Record<string, string> = {
  fever: "बुखार", pain: "दर्द", headache: "सिर दर्द", "body ache": "बदन दर्द", nausea: "जी मिचलाने",
  vomiting: "उल्टी", acidity: "एसिडिटी", cough: "खांसी", itching: "खुजली", dizziness: "चक्कर",
};
const COMPLAINT = `(${Object.keys(COMPLAINTS).join("|")})`;

const WEEKDAYS: Record<string, Phrase> = {
  monday: { en: "Monday", hi: "सोमवार" },
  tuesday: { en: "Tuesday", hi: "मंगलवार" },
  wednesday: { en: "Wednesday", hi: "बुधवार" },
  thursday: { en: "Thursday", hi: "गुरुवार" },
  friday: { en: "Friday", hi: "शुक्रवार" },
  saturday: { en: "Saturday", hi: "शनिवार" },
  sunday: { en: "Sunday", hi: "रविवार" },
};
const WEEKDAY = `(?:${Object.keys(WEEKDAYS).join("|")})s?`;

type Rule = [pattern: string, build: (groups: string[]) => Phrase];

/** Earlier rules win. Each Hindi sentence is fixed, so a number can only be copied. */
const RULES: Rule[] = [
  [`(\\d) (\\d) (\\d)(?: (\\d))?`, dayPattern],
  [`${LIMIT} ${TIMES} ${A_DAY}`, ([word, number]) => {
    const times = count(word ?? number);
    return { en: `not more than ${times} ${plural(times, "time")} in one day`, hi: `एक दिन में ${times} बार से ज़्यादा नहीं` };
  }],
  [`${LIMIT} ${N} ${UNIT} ${A_DAY}`, ([number, unit]) => {
    const amount = count(number);
    return { en: `not more than ${amount} ${plural(amount, unit)} in one day`, hi: `एक दिन में ${amount} ${UNITS[unit]} से ज़्यादा नहीं` };
  }],
  [`${TIMES} ${A_DAY}`, ([word, number]) => timesADay(count(word ?? number))],
  [`${TIMES} (?:a week|per week|every week|each week|weekly)`, ([word, number]) => timesAWeek(count(word ?? number))],
  ["weekly|every week", () => timesAWeek("1")],
  [`(?:only )?(?:on )?(every |each )?(${WEEKDAY}(?: (?:and )?${WEEKDAY})*)( only)?`, weekdays],
  ["od", () => timesADay("1")],
  ["bd|bid", () => timesADay("2")],
  ["tds|tid", () => timesADay("3")],
  ["qid|qds", () => timesADay("4")],
  [`(?:once )?every ${N} ${PERIOD}`, ([number, period]) => {
    const length = count(number);
    return { en: `once every ${length} ${plural(length, period)}`, hi: `हर ${length} ${PERIODS[period]} में 1 बार` };
  }],
  ["(?:once )?(?:monthly|(?:every|per|each) month)|once a month", () => ({ en: "once a month", hi: "महीने में 1 बार" })],
  [`every ${N} hours?|${N} hourly`, ([before, after]) => {
    const hours = count(before ?? after);
    return { en: `every ${hours} ${plural(hours, "hour")}`, hi: `हर ${hours} घंटे में` };
  }],
  ["every other day|every alternate day|on alternate days|alternate days?", () => ({ en: "every other day", hi: "एक दिन छोड़कर" })],
  [`once (?:every |in the |at )${DAY_PART}`, ([part]) => ({ en: `once ${DAY_PARTS[part].en}`, hi: `${DAY_PARTS[part].hi} 1 बार` })],
  ["(?:once )?nightly", () => DAY_PARTS.night],
  ["hs", () => DAY_PARTS.bedtime],
  [`(?:every |each |in the |at |daily at )?${DAY_PART}`, ([part]) => DAY_PARTS[part]],
  ["daily|every day", () => ({ en: "every day", hi: "रोज़" })],
  [`${N} minutes (before|after) ${MEAL}`, ([minutes, side, meal]) => ({
    en: `${count(minutes)} minutes ${side} ${MEALS[meal].en}`,
    hi: `${MEALS[meal].hi} ${side === "before" ? "से" : "के"} ${count(minutes)} मिनट ${side === "before" ? "पहले" : "बाद"}`,
  })],
  [`(before|after|with) ${MEAL}`, ([side, meal]) => ({ en: `${side} ${MEALS[meal].en}`, hi: `${MEALS[meal].hi} ${MEAL_SIDE[side]}` })],
  ["(?:on )?(?:an )?empty stomach", () => ({ en: "on an empty stomach", hi: "खाली पेट" })],
  [`(?:for )?${N} ${PERIOD}`, ([number, period]) => {
    const length = count(number);
    return { en: `for ${length} ${plural(length, period)}`, hi: `${length} ${PERIODS[period]} तक` };
  }],
  [`${N} ${UNIT} (?:in total|total|only)`, ([number, unit]) => {
    const amount = count(number);
    return { en: `${amount} ${plural(amount, unit)} in total`, hi: `कुल ${amount} ${UNITS[unit]}` };
  }],
  [`${N} ${UNIT}(?: per dose| each time| at a time)?`, ([number, unit]) => {
    const amount = count(number);
    return { en: `${amount} ${plural(amount, unit)} at a time`, hi: `एक बार में ${amount} ${UNITS[unit]}` };
  }],
  [`${N} (?:per dose|each time|at a time)`, ([number]) => ({ en: `${count(number)} at a time`, hi: `एक बार में ${count(number)}` })],
  ["(?:only )?(?:when|if|as) (?:needed|required)|sos|prn", () => ({ en: "only when needed", hi: "सिर्फ़ ज़रूरत पड़ने पर" })],
  // A reason is not a condition: "for acidity" must not tell the patient to skip a daily dose.
  [`for ${COMPLAINT}`, ([complaint]) => ({ en: `for ${complaint}`, hi: `${COMPLAINTS[complaint]} के लिए` })],
  [`(?:only for|(?:only )?(?:if|when there is|if there is)) ${COMPLAINT}`, ([complaint]) => ({ en: `only if you have ${complaint}`, hi: `सिर्फ़ ${COMPLAINTS[complaint]} होने पर` })],
  [`(?:single dose|one dose) (?:then )?repeat(?:ed)? (?:once )?after ${N} ${PERIOD}`, ([number, period]) => {
    const length = count(number);
    return {
      en: `only one time now, then one time after ${length} ${plural(length, period)}`,
      hi: `अभी सिर्फ़ 1 बार, फिर ${length} ${PERIODS[period]} बाद 1 बार`,
    };
  }],
  ["(?:on|after) waking(?: up)?(?: in the morning)?|when you wake up", () => ({ en: "when you wake up", hi: "सुबह उठते ही" })],
  ["single dose|one dose", () => ({ en: "only one time", hi: "सिर्फ़ 1 बार" })],
  ["immediately|right away|right now|now|stat", () => ({ en: "now", hi: "अभी" })],
];

function timesADay(times: string): Phrase {
  return { en: `${times} ${plural(times, "time")} a day`, hi: `दिन में ${times} बार` };
}

function timesAWeek(times: string): Phrase {
  return { en: `${times} ${plural(times, "time")} a week`, hi: `हफ्ते में ${times} बार` };
}

function weekdays([every, days]: string[]): Phrase {
  const isRepeated = every !== undefined || /days/.test(days);
  const named = Object.keys(WEEKDAYS).filter((day) => days.includes(day)).map((day) => WEEKDAYS[day]);
  const en = named.map((day) => day.en).join(" and ");
  const hi = named.map((day) => day.hi).join(" और ");
  return isRepeated ? { en: `every ${en}`, hi: `हर ${hi}` } : { en: `on ${en}`, hi: `${hi} को` };
}

/** 1-0-1 is morning, afternoon, night. A fourth number adds the evening. */
function dayPattern(amounts: string[]): Phrase {
  const parts = amounts[3] === undefined
    ? ["morning", "afternoon", "night"]
    : ["morning", "afternoon", "evening", "night"];
  const taken = parts.flatMap((part, index) => (amounts[index] === "0" ? [] : [{ part, amount: amounts[index] }]));
  return {
    en: taken.map(({ part, amount }) => `${amount} ${DAY_PARTS[part].en}`).join(", "),
    hi: taken.map(({ part, amount }) => `${DAY_PARTS[part].hi} ${amount}`).join(", "),
  };
}

const COMPILED = RULES.map(([pattern, build]) => ({ expression: new RegExp(`^(?:${pattern})(?= |$)`), build }));

/** These symbols carry meaning that is lost once punctuation is removed, as in 1/2. */
const UNSAFE_SYMBOLS = /[/½¼¾<>+%~]/;

/**
 * Fixed patient sentences for an instruction. Null unless every word was
 * understood, because a partly translated dose could mislead.
 */
export function patientPhrases(text: string): Phrase[] | null {
  if (UNSAFE_SYMBOLS.test(text)) return null;
  const phrases: Phrase[] = [];
  let rest = normalise(text);
  while (rest) {
    if (phrases.length > 0) rest = rest.replace(/^and /, "");
    const rule = COMPILED.find(({ expression }) => expression.test(rest));
    const match = rule && rest.match(rule.expression);
    if (!rule || !match) return null;
    phrases.push(rule.build(match.slice(1)));
    rest = rest.slice(match[0].length).trim();
  }
  return phrases.length > 0 ? phrases : null;
}

/** For a medicine taken only when needed, "for fever" is the condition. */
export function whenNeededPhrases(text: string): Phrase[] | null {
  return patientPhrases(text.trim().replace(/^for /i, "only for "));
}

const RETURN_VISIT = new RegExp(
  `^(?:(?:return|review|come back|follow up|revisit|recheck)(?: visit)? )?(?:after |in )?${N} ${PERIOD}$`,
);

const RETURN_IF_NOT_BETTER = /^(?:(?:return|come back|review) )?(?:only )?if not better$/;

export function followUpPhrase(text: string): Phrase | null {
  if (RETURN_IF_NOT_BETTER.test(normalise(text))) {
    return { en: "Come back if you are not better", hi: "आराम न मिले तो फिर दिखाएं" };
  }
  const match = UNSAFE_SYMBOLS.test(text) ? null : normalise(text).match(RETURN_VISIT);
  if (!match) return null;
  const length = count(match[1]);
  return {
    en: `Come back after ${length} ${plural(length, match[2])}`,
    hi: `${length} ${PERIODS[match[2]]} बाद फिर दिखाएं`,
  };
}
