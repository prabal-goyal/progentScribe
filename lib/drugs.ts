import { normalise } from "./text";

export interface Drug {
  ingredients: string[];
  classes: string[];
  /** Common strengths in mg. Empty when the brand is usually ordered without one. */
  strengths: number[];
}

const CLASS_BY_INGREDIENT: Record<string, string> = {
  amoxicillin: "penicillin",
  ampicillin: "penicillin",
  cefixime: "cephalosporin",
  cefuroxime: "cephalosporin",
  ceftriaxone: "cephalosporin",
  cefpodoxime: "cephalosporin",
  azithromycin: "macrolide",
  ciprofloxacin: "fluoroquinolone",
  levofloxacin: "fluoroquinolone",
  ofloxacin: "fluoroquinolone",
  norfloxacin: "fluoroquinolone",
  sulfamethoxazole: "sulfonamide antibiotic",
  ibuprofen: "nsaid",
  diclofenac: "nsaid",
  aceclofenac: "nsaid",
  naproxen: "nsaid",
  nimesulide: "nsaid",
  "mefenamic acid": "nsaid",
  aspirin: "nsaid",
};

/**
 * Common general-medicine names: [names, ingredients, strengths].
 * Deliberately small. A pharmacist must review it before any real use.
 */
const ROWS: [string, string, number[]][] = [
  ["dolo|crocin|calpol|paracetamol|pcm", "paracetamol", [500, 650]],
  ["combiflam", "ibuprofen+paracetamol", []],
  ["brufen|ibuprofen", "ibuprofen", [200, 400, 600]],
  ["voveran|diclofenac", "diclofenac", [50, 75, 100]],
  ["zerodol|aceclofenac", "aceclofenac", [100, 200]],
  ["zerodol p", "aceclofenac+paracetamol", []],
  ["zerodol sp", "aceclofenac+paracetamol+serratiopeptidase", []],
  ["sumo", "nimesulide+paracetamol", []],
  ["naproxen|naprosyn", "naproxen", [250, 500]],
  ["meftal|mefenamic acid", "mefenamic acid", [250, 500]],
  ["meftal spas", "mefenamic acid+dicyclomine", []],
  ["ultracet", "tramadol+paracetamol", []],
  ["ecosprin|aspirin", "aspirin", [75, 150, 325]],
  ["disprin", "aspirin", []],
  ["sinarest", "paracetamol+chlorpheniramine+phenylephrine", []],
  ["cheston cold", "paracetamol+cetirizine+phenylephrine", []],
  ["cyclopam", "dicyclomine+paracetamol", []],
  ["augmentin|clavam|moxikind cv", "amoxicillin+clavulanate", [375, 625, 1000]],
  ["amoxicillin|amoxycillin|mox|novamox", "amoxicillin", [250, 500]],
  ["ampicillin", "ampicillin", [250, 500]],
  ["azithromycin|azithral|azee", "azithromycin", [250, 500]],
  ["cefixime|taxim o|zifi", "cefixime", [100, 200, 400]],
  ["cefuroxime|ceftum", "cefuroxime", [250, 500]],
  ["cefpodoxime|cepodem", "cefpodoxime", [100, 200]],
  ["ceftriaxone|monocef", "ceftriaxone", [250, 500, 1000]],
  ["ciprofloxacin|ciplox", "ciprofloxacin", [250, 500, 750]],
  ["levofloxacin|levoflox", "levofloxacin", [250, 500, 750]],
  ["ofloxacin|oflox", "ofloxacin", [200, 400]],
  ["norfloxacin|norflox", "norfloxacin", [400]],
  ["metronidazole|metrogyl|flagyl", "metronidazole", [200, 400]],
  ["doxycycline|doxy", "doxycycline", [100]],
  ["septran|bactrim", "sulfamethoxazole+trimethoprim", []],
  ["pantoprazole|pan|pantocid", "pantoprazole", [20, 40]],
  ["pan d", "pantoprazole+domperidone", []],
  ["omeprazole|omez", "omeprazole", [10, 20, 40]],
  ["omez d", "omeprazole+domperidone", []],
  ["rabeprazole|razo", "rabeprazole", [10, 20]],
  ["razo d", "rabeprazole+domperidone", []],
  ["domperidone|domstal", "domperidone", [10]],
  ["ondansetron|ondem|emeset", "ondansetron", [4, 8]],
  ["dicyclomine", "dicyclomine", [10, 20]],
  ["loperamide", "loperamide", [2]],
  ["ors|electral", "oral rehydration salts", []],
  ["cetirizine|cetzine|okacet", "cetirizine", [5, 10]],
  ["levocetirizine", "levocetirizine", [5, 10]],
  ["fexofenadine|allegra", "fexofenadine", [120, 180]],
  ["montair lc|montek lc", "montelukast+levocetirizine", []],
  ["ascoril ls", "ambroxol+levosalbutamol+guaifenesin", []],
  ["metformin|glycomet", "metformin", [250, 500, 850, 1000]],
  ["glycomet gp", "metformin+glimepiride", []],
  ["glimepiride|amaryl", "glimepiride", [1, 2, 3, 4]],
  ["telmisartan|telma", "telmisartan", [20, 40, 80]],
  ["telma h", "telmisartan+hydrochlorothiazide", []],
  ["telma am", "telmisartan+amlodipine", []],
  ["amlodipine|amlong", "amlodipine", [2.5, 5, 10]],
  ["losartan", "losartan", [25, 50, 100]],
  ["atenolol", "atenolol", [25, 50, 100]],
  ["atorvastatin|atorva", "atorvastatin", [10, 20, 40, 80]],
  ["rosuvastatin|rosuvas", "rosuvastatin", [5, 10, 20, 40]],
  ["flexon", "ibuprofen+paracetamol", []],
  ["wikoryl", "paracetamol+chlorpheniramine+phenylephrine", []],
  ["becosules|becosule", "vitamin b complex+vitamin c", []],
  ["neurobion forte|polybion", "vitamin b complex", []],
  ["zincovit|supradyn|a to z", "multivitamins+minerals", []],
  ["orofer xt", "ferrous ascorbate+folic acid", []],
  ["livogen", "ferrous fumarate+folic acid", []],
  ["shelcal", "calcium carbonate+vitamin d3", [250, 500]],
  ["thyroxine|levothyroxine|thyronorm|eltroxin", "levothyroxine", []],
];

const DRUGS = new Map<string, Drug>(
  ROWS.flatMap(([names, contents, strengths]) => {
    const ingredients = contents.split("+");
    const classes = ingredients.flatMap((item) => CLASS_BY_INGREDIENT[item] ?? []);
    return names
      .split("|")
      .map((name): [string, Drug] => [name, { ingredients, classes, strengths }]);
  }),
);

const FORM_WORDS = /\b(tab|tablet|tablets|cap|capsule|capsules|syp|syrup|inj|injection)\b/g;

export interface DrugMatch {
  drug: Drug;
  /** False when only the first word is known, such as an unlisted suffix. */
  exact: boolean;
}

export function findDrug(name: string): DrugMatch | null {
  const key = normalise(name).replace(FORM_WORDS, " ").replace(/\s+/g, " ").trim();
  const withoutStrength = key.replace(/ \d.*$/, "");
  const exact = DRUGS.get(key) ?? DRUGS.get(withoutStrength);
  if (exact) return { drug: exact, exact: true };
  const base = DRUGS.get(key.split(" ")[0]);
  return base ? { drug: base, exact: false } : null;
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
