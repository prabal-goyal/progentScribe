import { numbersIn } from "./numbers";
import { normalise } from "./text";

const PER_DAY: [RegExp, number][] = [
  [/\b(qid|qds|four times|4 times|char baar|chaar baar|4 baar)\b|चार बार/, 4],
  [/\b(tds|tid|thrice|three times|3 times|teen baar|teen time|3 baar)\b|तीन बार/, 3],
  [/\b(bd|bid|twice|two times|2 times|do baar|do time|2 baar)\b|दो बार/, 2],
  [/\b(od|once|one time|1 time|ek baar|ek time|1 baar|daily|roz|rozana|hs)\b|एक बार|रोज/, 1],
];

/** "Din mein teen", "3 in a day": a count, with or without the word "times". */
const COUNT_PER_DAY = [
  /(?:^|(\S+) )(?:din mein|din me|दिन में) (\S+)/,
  /()(\S+)(?: times| tablets?| doses?)? (?:a|per|in a|in one) day(?: |$)/,
];
const MOST_DOSES_A_DAY = 6;

function countPerDay(words: string): number | null {
  for (const expression of COUNT_PER_DAY) {
    const match = words.match(expression);
    if (!match) continue;
    // "Do din mein ek" is every two days, not one a day.
    if (match[1] && numbersIn(match[1]).size > 0) continue;
    const [count] = numbersIn(match[2]);
    if (Number.isInteger(count) && count >= 1 && count <= MOST_DOSES_A_DAY) return count;
  }
  return null;
}

const HOURLY = /(?:every|har|हर) (\S+) (?:hours?|hourly|ghante|ghanton|घंटे|घण्टे)|(\S+) hourly/;

const DAY_PARTS = [
  /\b(subah|morning|waking|wake up|breakfast|nashte|naashte)\b|सुबह|नाश्ते/,
  /\b(dopahar|dopaher|afternoon|lunch)\b|दोपहर/,
  /\b(shaam|sham|evening)\b|शाम/,
  /\b(raat|night|nightly|bedtime|dinner)\b|रात/,
];

const DAYS_IN_A_WEEK = 7;

const WEEKDAYS = [
  "mondays?|som(?:war|vaar|var|waar)|सोमवार",
  "tuesdays?|mangal(?:war|vaar|var|waar)|मंगलवार",
  "wednesdays?|budh(?:war|vaar|var|waar)|बुधवार",
  "thursdays?|guru(?:war|vaar|var|waar)|brihaspati(?:war|vaar|var|waar)|गुरुवार|गुरूवार|बृहस्पतिवार|वीरवार",
  "fridays?|shukra?(?:war|vaar|var|waar)|शुक्रवार",
  "saturdays?|shani(?:war|vaar|var|waar)|शनिवार",
  "sundays?|ravi(?:war|vaar|var|waar)|it(?:war|vaar|var|waar)|रविवार|इतवार",
  // "From Monday" or "Monday tak" is a start or an end, not a weekly dose.
].map((names) => new RegExp(`(?<!(?:from|since|starting|until|till) )(?<!\\S)(?:${names})(?!\\S)(?! (?:se|tak|से|तक)(?: |$))`));

const WEEK = "(?:hafte|hafta|haftey|saptah|हफ\u093c?्ते|हफ\u093c?्ता|सप्ताह)";
const ONLY = "(?:(?:only|sirf|bas|keval|सिर्फ\u093c?|बस|केवल) )?";

/** Each finds the words around "week". A bare "for a week" is a length, so it needs a count. */
const PER_WEEK: { expression: RegExp; needsCount: boolean }[] = [
  { expression: /(?:^|(\S+) )(?:(?:times?|days?) )?(?:in )?a week(?: |$)/, needsCount: true },
  { expression: /(?:^|(\S+) )(?:(?:times?|days?) )?(?:(?:per|every|each) week|weekly)(?: (\S+)|$)/, needsCount: false },
  { expression: new RegExp(`(?:har|हर) ${WEEK}(?: ${ONLY}(\\S+)|$)`), needsCount: false },
  { expression: new RegExp(`(?:^|(\\S+) )(?:baar |बार )?${WEEK} (?:mein|me|main|में)(?: ${ONLY}(\\S+)|$)`), needsCount: true },
];

function daysPerWeek(words: string): number | null {
  const named = WEEKDAYS.filter((weekday) => weekday.test(words)).length;
  if (named > 0) return named;
  for (const { expression, needsCount } of PER_WEEK) {
    const match = words.match(expression);
    if (!match) continue;
    const [before, after] = [match[1], match[2]].map((word) => (word ? [...numbersIn(word)][0] : undefined));
    // "Do hafte mein ek" is every two weeks. It must not be read as weekly.
    if (after !== undefined && before !== undefined && before > 1) continue;
    const count = after ?? before;
    if (count !== undefined && Number.isInteger(count) && count >= 1 && count <= DAYS_IN_A_WEEK) return count;
    if (!needsCount) return 1;
  }
  return null;
}

const DAYS_IN_A_MONTH = 30;
const MONTH = "(?:mahine|maheene|mahina|महीने|महीना)";
const IN = "(?:mein|me|main|में)";

/** "Every two weeks", "15 din mein": the number of units between doses. */
const LONG_GAPS: [daysInUnit: number, expression: RegExp][] = [
  [1, new RegExp(`(?:every|once in|har|हर) (\\S+) (?:days|din|दिन)(?: |$)|(?:^| )(\\S+) (?:din|दिन) ${IN}(?: |$)`)],
  [DAYS_IN_A_WEEK, new RegExp(`(?:every|once in|har|हर) (\\S+) (?:weeks|${WEEK})(?: |$)|(?:^| )(\\S+) ${WEEK} ${IN}(?: |$)`)],
  [DAYS_IN_A_MONTH, new RegExp(`(?:every|once in|har|हर) (\\S+) (?:months|${MONTH})(?: |$)|(?:^| )(\\S+) ${MONTH} ${IN}(?: |$)`)],
];
const MONTHLY = new RegExp(
  `(?:once|one time) (?:a|in a) month|(?:every|each|per) month|monthly|(?:har|हर) ${MONTH}|(?:^| )${MONTH} ${IN} (?:${ONLY})(?:ek|1|एक)(?: |$)`,
);

function daysBetweenDoses(words: string): number | null {
  for (const [daysInUnit, expression] of LONG_GAPS) {
    const match = words.match(expression);
    const [units] = match ? numbersIn(match[1] ?? match[2]) : [];
    if (units > 1) return units * daysInUnit;
  }
  return MONTHLY.test(words) ? DAYS_IN_A_MONTH : null;
}

const ALTERNATE_DAYS = /(?:every (?:other|alternate|second)|alternate) days?(?: |$)|ek din chh?od|एक दिन छोड/;

/** Doses per day, or null when the words don't say. Less than 1 means not every day. */
export function dosesPerDay(text: string): number | null {
  const words = normalise(text);

  const gap = daysBetweenDoses(words);
  if (gap !== null) return 1 / gap;
  const weekly = daysPerWeek(words);
  if (weekly !== null) return weekly / DAYS_IN_A_WEEK;
  if (ALTERNATE_DAYS.test(words)) return 1 / 2;

  const pattern = words.match(/\b([0-4]) ([0-4]) ([0-4])(?: ([0-4]))?\b/);
  if (pattern) {
    return pattern.slice(1).filter((part) => part && part !== "0").length;
  }

  const hourly = words.match(HOURLY);
  if (hourly) {
    const [hours] = numbersIn(hourly[1] ?? hourly[2]);
    return hours ? 24 / hours : null;
  }

  const explicit = PER_DAY.find(([expression]) => expression.test(words));
  if (explicit && explicit[1] > 1) return explicit[1];

  const count = countPerDay(words);
  if (count && count > 1) return count;

  const parts = DAY_PARTS.filter((part) => part.test(words)).length;
  return parts || (explicit?.[1] ?? count);
}

export function isSingleDose(text: string): boolean {
  return /\b(stat|(?:single|one) (?:dose|application)(?! (?:daily|a day|every|each|per|at|in the|before|after))|only once|just once|now|immediately|right away)\b/.test(
    normalise(text),
  );
}
