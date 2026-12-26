import { normalise } from "./text";

const NUMBER_WORDS: Record<string, number> = {};

function addWords(value: number, words: string): void {
  for (const word of words.split(" ")) NUMBER_WORDS[normalise(word)] = value;
}

addWords(0, "zero shunya शून्य");
addWords(0.5, "half aadha aadhi aadhe adha adhi adhe आधा आधी आधे");
addWords(0.25, "quarter");
addWords(1, "a an one once ek एक");
addWords(1.5, "dedh डेढ़ डेढ");
addWords(2, "two twice do दो");
addWords(2.5, "dhai dhaai ढाई");
addWords(3, "three thrice teen tin तीन");
addWords(4, "four char chaar चार");
addWords(5, "five panch paanch पांच पाँच");
addWords(6, "six chhe che chhah छह छे छः");
addWords(7, "seven saat sat सात");
addWords(8, "eight aath aat आठ");
addWords(9, "nine nau नौ");
addWords(10, "ten das dus दस");
addWords(11, "eleven gyarah ग्यारह");
addWords(12, "twelve barah बारह");
addWords(13, "thirteen terah तेरह");
addWords(14, "fourteen chaudah चौदह");
addWords(15, "fifteen pandrah पंद्रह पन्द्रह");
addWords(16, "sixteen solah सोलह");
addWords(17, "seventeen satrah सत्रह");
addWords(18, "eighteen atharah अठारह");
addWords(19, "nineteen unnis उन्नीस");
addWords(20, "twenty bees बीस");
addWords(25, "pachees pachis पच्चीस");
addWords(30, "thirty tees तीस");
addWords(40, "forty chalis chaalis चालीस");
addWords(50, "fifty pachas pachaas पचास");
addWords(60, "sixty saath साठ");
addWords(70, "seventy sattar सत्तर");
addWords(75, "pachhattar pachattar पचहत्तर");
addWords(80, "eighty assi अस्सी");
addWords(90, "ninety nabbe नब्बे");

/** Hindi has a separate word for every number up to 99. */
const COMPOUNDS: [number, string][] = [
  [21, "ikkis इक्कीस"],
  [22, "bais baees बाईस"],
  [23, "teis तेईस"],
  [24, "chaubis चौबीस"],
  [26, "chhabbis chabbis छब्बीस"],
  [27, "sattais सत्ताईस"],
  [28, "atthais athais अट्ठाईस अठाईस"],
  [29, "untis unatis उनतीस"],
  [31, "ikattis इकतीस"],
  [32, "battis बत्तीस"],
  [33, "taintis tentis तैंतीस"],
  [34, "chauntis चौंतीस"],
  [35, "paintis पैंतीस"],
  [36, "chhattis chattis छत्तीस"],
  [37, "saintis सैंतीस"],
  [38, "adtis अड़तीस"],
  [39, "untalis unchalis उनतालीस"],
  [41, "iktalis इकतालीस"],
  [42, "bayalis बयालीस"],
  [43, "taintalis तैंतालीस"],
  [44, "chauvalis chavalis चौवालीस चवालीस"],
  [45, "paintalis पैंतालीस"],
  [46, "chhiyalis छियालीस"],
  [47, "saintalis सैंतालीस"],
  [48, "adtalis अड़तालीस"],
  [49, "unchas उनचास"],
  [51, "ikyavan इक्यावन"],
  [52, "bavan बावन"],
  [53, "tirpan तिरपन"],
  [54, "chauvan chawwan चौवन"],
  [55, "pachpan पचपन"],
  [56, "chhappan chappan छप्पन"],
  [57, "sattavan सत्तावन"],
  [58, "atthavan athavan अट्ठावन"],
  [59, "unsath उनसठ"],
  [61, "iksath इकसठ"],
  [62, "basath बासठ"],
  [63, "tirsath तिरसठ"],
  [64, "chausath चौंसठ"],
  [65, "painsath पैंसठ"],
  [66, "chhiyasath छियासठ"],
  [67, "sadsath सड़सठ"],
  [68, "adsath अड़सठ"],
  [69, "unhattar उनहत्तर"],
  [71, "ikhattar इकहत्तर"],
  [72, "bahattar बहत्तर"],
  [73, "tihattar तिहत्तर"],
  [74, "chauhattar चौहत्तर"],
  [76, "chhihattar छिहत्तर"],
  [77, "satahattar सतहत्तर"],
  [78, "athahattar अठहत्तर"],
  [79, "unasi उनासी उन्यासी"],
  [81, "ikyasi इक्यासी"],
  [82, "bayasi बयासी"],
  [83, "tirasi तिरासी"],
  [84, "chaurasi चौरासी"],
  [85, "pachasi पचासी"],
  [86, "chhiyasi छियासी"],
  [87, "sattasi सत्तासी"],
  [88, "atthasi athasi अट्ठासी अठासी"],
  [89, "navasi नवासी"],
  [91, "ikyanve इक्यानवे"],
  [92, "banve बानवे"],
  [93, "tiranve तिरानवे"],
  [94, "chauranve चौरानवे"],
  [95, "pachanve पचानवे पंचानवे"],
  [96, "chhiyanve छियानवे"],
  [97, "sattanve सत्तानवे"],
  [98, "atthanve अट्ठानवे"],
  [99, "ninyanve निन्यानवे"],
];
COMPOUNDS.forEach(([value, words]) => addWords(value, words));

/** English numbers written in Hindi script, as in "डी थ्री". */
const ENGLISH_IN_DEVANAGARI: [number, string][] = [
  [1, "वन"], [2, "टू"], [3, "थ्री"], [4, "फोर"], [5, "फाइव फाईव"], [6, "सिक्स"], [7, "सेवन"], [8, "एट"], [9, "नाइन"],
  [10, "टेन"], [12, "ट्वेल्व"], [15, "फिफ्टीन"], [20, "ट्वेंटी"], [25, "ट्वेंटीफाइव"], [30, "थर्टी"], [40, "फोर्टी"],
  [50, "फिफ्टी"], [60, "सिक्सटी सिक्स्टी"], [75, "सेवेंटीफाइव"], [80, "एटी"], [90, "नाइंटी"],
];
ENGLISH_IN_DEVANAGARI.forEach(([value, words]) => addWords(value, words));

/** Roman spellings of Hindi numbers vary: "attaees", "atthais" and "athais" are all 28. */
function foldSpelling(word: string): string {
  return word
    .replace(/w/g, "v")
    .replace(/(?<=[a-z])h/g, "")
    .replace(/ee/g, "i")
    .replace(/a+i/g, "ai")
    .replace(/(.)\1+/g, "$1");
}
/** Short words are left out, because they could match ordinary ones. */
const MIN_LETTERS_TO_FOLD = 5;
const FOLDED = new Map<string, number | null>();
for (const [value, words] of COMPOUNDS) {
  for (const word of words.split(" ").filter((item) => /^[a-z]+$/.test(item))) {
    const folded = foldSpelling(word);
    // Two numbers that fold to the same letters can't be told apart.
    FOLDED.set(folded, FOLDED.has(folded) && FOLDED.get(folded) !== value ? null : value);
  }
}

const ORDINALS: [number, string][] = [
  [1, "first pehla pehle pehli पहला पहली पहले"],
  [2, "second doosra dusra doosre dusre doosri dusri दूसरा दूसरी दूसरे"],
  [3, "third teesra tisra teesre teesri तीसरा तीसरी तीसरे"],
  [4, "fourth chautha chauthe chauthi चौथा चौथी चौथे"],
  [5, "fifth paanchwa panchwa paanchwan paanchwe paanchwi पांचवा पाँचवा पांचवां पाँचवाँ पांचवीं"],
  [6, "sixth chhatha chhata chhathe chhathi छठा छठी छठे"],
  [7, "seventh saatwa satwa saatwan saatwe saatwi सातवां सातवाँ सातवा सातवीं"],
  [8, "eighth aathwa athwa aathwan aathwe aathwi आठवां आठवाँ आठवा आठवीं"],
  [9, "ninth nauwa nauwan nauwe nauwi नौवां नौवाँ नौवा नौवीं"],
  [10, "tenth daswa dasva daswan daswe daswi दसवां दसवाँ दसवा दसवीं"],
];
ORDINALS.forEach(([value, words]) => addWords(value, words));

const LAKH = 100_000;
const MULTIPLIERS: Record<string, number> = {
  lakh: LAKH, lac: LAKH, लाख: LAKH,
  hundred: 100, sau: 100, सौ: 100,
  thousand: 1000, hazaar: 1000, hazar: 1000, हजार: 1000, [normalise("हज़ार")]: 1000,
};

/** Hindi quarter words change the number after them: "saadhe teen" is 3.5. */
const ADJUSTMENTS = new Map<string, number>(
  (
    [
      [0.5, "saadhe sadhe saade sade साढ़े साढे"],
      [0.25, "sava sawa savaa सवा"],
      [-0.25, "paune पौने"],
    ] as [number, string][]
  ).flatMap(([value, words]) =>
    words.split(" ").map((word): [string, number] => [normalise(word), value]),
  ),
);

type Token = { kind: "number" | "times" | "adjust"; value: number } | { kind: "point" };

/** "Two five" after the point is .25, and "zero five" is .05. */
function readDecimals(run: Token[]): (string | number)[] {
  const values = run.flatMap((token) => (token.kind === "number" ? [token.value] : []));
  const areSingleDigits = values.length > 1 && values.every((value) => Number.isInteger(value) && value <= 9);
  return areSingleDigits ? [values.join("")] : readRun(run);
}

function toToken(word: string): Token | null {
  const digits = word.match(/^(\d+(?:\.\d+)?)(?:mg|mcg|ml|g|gm|iu|k)?$/);
  if (digits) return { kind: "number", value: Number(digits[1]) };
  if (word in NUMBER_WORDS) return { kind: "number", value: NUMBER_WORDS[word] };
  const respelled = word.length >= MIN_LETTERS_TO_FOLD ? FOLDED.get(foldSpelling(word)) : undefined;
  if (respelled) return { kind: "number", value: respelled };
  const adjustment = ADJUSTMENTS.get(word);
  if (adjustment !== undefined) return { kind: "adjust", value: adjustment };
  if (word in MULTIPLIERS) return { kind: "times", value: MULTIPLIERS[word] };
  if (word === "point" || word === "पॉइंट") return { kind: "point" };
  return null;
}

function applyAdjustments(run: Token[]): Token[] {
  return run.flatMap((token, index): Token[] => {
    if (token.kind === "adjust") {
      // "Sava sau" has no number in between: it means 1.25 hundreds.
      return run[index + 1]?.kind === "number" ? [] : [{ kind: "number", value: 1 + token.value }];
    }
    const previous = run[index - 1];
    return token.kind === "number" && previous?.kind === "adjust"
      ? [{ kind: "number", value: token.value + previous.value }]
      : [token];
  });
}

function mergeTensAndUnits(values: number[]): number[] {
  const merged: number[] = [];
  for (const value of values) {
    const previous = merged.at(-1);
    const joins =
      previous !== undefined && previous >= 20 && previous < 100 &&
      previous % 10 === 0 && value >= 1 && value <= 9;
    if (joins) merged[merged.length - 1] = previous + value;
    else merged.push(value);
  }
  return merged;
}

/** Every number a run of spoken words could mean: "six twenty five" gives 625. */
function readRun(run: Token[]): number[] {
  const point = run.findIndex((token) => token.kind === "point");
  if (point > 0 && point < run.length - 1) {
    const whole = readRun(run.slice(0, point));
    const fraction = readDecimals(run.slice(point + 1));
    const decimals = whole.flatMap((left) =>
      fraction.map((right) => Number(`${left}.${right}`)),
    );
    // The parts alone are left out: "zero point five" must never support a dose of 5.
    return decimals.filter(Number.isFinite);
  }

  const plain = run.flatMap((token) => (token.kind === "number" ? [token.value] : []));
  const found = [...plain];
  if (run.some((token) => token.kind === "times")) {
    let total = 0;
    let current = 0;
    for (const token of run) {
      if (token.kind === "number") current += token.value;
      if (token.kind === "times") {
        const scaled = (current || 1) * token.value;
        if (token.value >= 1000) total += scaled;
        current = token.value >= 1000 ? 0 : scaled;
      }
    }
    found.push(total + current);
    return found;
  }

  const merged = mergeTensAndUnits(plain);
  found.push(...merged);
  for (let index = 0; index < merged.length - 1; index += 1) {
    const [left, right] = [merged[index], merged[index + 1]];
    if (left >= 1 && left <= 9 && right >= 10 && right <= 99) {
      found.push(left * 100 + right);
    }
  }
  return found;
}

export function numbersIn(text: string): Set<number> {
  const found = new Set<number>();
  let run: Token[] = [];
  const flush = () => {
    readRun(applyAdjustments(run)).forEach((value) => found.add(value));
    run = [];
  };
  const separated = normalise(text).replace(/(\d)([a-z])/g, "$1 $2");
  for (const word of separated.split(" ")) {
    const token = toToken(word);
    if (token) run.push(token);
    else if (word !== "and" && word !== "aur") flush();
  }
  flush();
  return found;
}
