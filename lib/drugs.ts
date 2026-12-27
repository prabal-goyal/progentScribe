import { BRAND_ROWS, CLASSES, COMMON_PAIR_ROWS, HAND_PICKED_ROWS, SOURCED_ROWS } from "./drug-list";
import { normalise } from "./text";

export interface Drug {
  ingredients: string[];
  classes: string[];
  /** Common strengths in mg. Empty when the brand is usually ordered without one. */
  strengths: number[];
}

const CLASS_BY_INGREDIENT = new Map(
  Object.entries(CLASSES).flatMap(([name, ingredients]) => ingredients.map((item) => [item, name] as const)),
);

const DRUGS = new Map<string, Drug>(
  [...HAND_PICKED_ROWS, ...SOURCED_ROWS, ...BRAND_ROWS, ...COMMON_PAIR_ROWS].flatMap(([names, contents, strengths]) => {
    const ingredients = contents.split("+");
    const classes = ingredients.flatMap((item) => CLASS_BY_INGREDIENT.get(item) ?? []);
    return names
      .split("|")
      .map((name): [string, Drug] => [name, { ingredients, classes, strengths }]);
  }),
);

const FORM_WORDS = /\b(tab|tablet|tablets|cap|capsule|capsules|syp|syrup|inj|injection)\b/g;

const STRENGTH = / \d+(?:\.\d+)?(?: ?(?:mg|mcg|gm|g))?(?= |$)/;
/** How a tablet releases or is taken. Any other ending, such as the H in "Telma 40 H", is a different medicine. */
const RELEASE_WORDS = /\b(?:sr|xr|er|xl|cr|od|dt|md)\b/g;

export interface DrugMatch {
  drug: Drug;
  /** False when only the first word is known, such as an unlisted suffix. */
  exact: boolean;
}

export function findDrug(name: string): DrugMatch | null {
  const key = normalise(name).replace(FORM_WORDS, " ").replace(/\s+/g, " ").trim();
  const withoutStrength = key.replace(STRENGTH, " ").replace(RELEASE_WORDS, " ").replace(/\s+/g, " ").trim();
  const exact = DRUGS.get(key) ?? DRUGS.get(withoutStrength);
  if (exact) return { drug: exact, exact: true };
  const base = DRUGS.get(key.split(" ")[0]);
  return base ? { drug: base, exact: false } : null;
}

const EVERYDAY = new Set(HAND_PICKED_ROWS.flatMap(([names]) => names.split("|")).map((name) => DRUGS.get(name)));

/** The longer the list, the likelier a misheard name is another real medicine, so only everyday ones pass unasked. */
export function isEverydayMedicine(name: string): boolean {
  const match = findDrug(name);
  return match !== null && match.exact && EVERYDAY.has(match.drug);
}

export function listedDrugNames(): string[] {
  return [...DRUGS.keys()];
}

const ALLERGY_GROUPS: [RegExp, string][] = [
  [/\bpenicillins?\b/, "penicillin"],
  [/\b(sulfa|sulpha|sulfonamides?)\b/, "sulfonamide antibiotic"],
  [/\b(nsaids?|painkillers?|pain killers?)\b/, "nsaid"],
  [/\bcephalosporins?\b/, "cephalosporin"],
  [/\b(quinolones?|fluoroquinolones?)\b/, "fluoroquinolone"],
  [/\bmacrolides?\b/, "macrolide"],
];

/** Ingredients and classes an allergy covers. Empty means we can't check it. */
export function allergyTargets(allergy: string): string[] {
  const text = normalise(allergy);
  const group = ALLERGY_GROUPS.find(([expression]) => expression.test(text));
  if (group) return [group[1]];
  const match = findDrug(text.replace(/\b(allergy|allergic|to)\b/g, " "));
  return match ? [...match.drug.ingredients, ...match.drug.classes] : [];
}
