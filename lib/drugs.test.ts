import { describe, expect, it } from "vitest";
import { BRAND_ROWS, CLASSES, COMMON_PAIR_ROWS, HAND_PICKED_ROWS, SOURCED_ROWS } from "./drug-list";
import { allergyTargets, findDrug, isEverydayMedicine } from "./drugs";

const ROWS = [...HAND_PICKED_ROWS, ...SOURCED_ROWS, ...BRAND_ROWS, ...COMMON_PAIR_ROWS];

describe("the medicine list", () => {
  it("names every medicine once, in the form it is searched by", () => {
    const names = ROWS.flatMap(([row]) => row.split("|"));
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
    expect(names.filter((name) => !findDrug(name)?.exact)).toEqual([]);
  });

  it("has no family member that isn't an ingredient in the list", () => {
    const ingredients = new Set(ROWS.flatMap(([, row]) => row.split("+")));
    expect(Object.values(CLASSES).flat().filter((item) => !ingredients.has(item))).toEqual([]);
  });

  it.each([
    ["Voveran", "Etoricoxib"], ["Metrogyl", "Tinidazole"], ["Tegretol", "Eptoin"], ["Cetirizine", "Atarax"],
    ["Omez", "Nexpro"], ["Cardace", "Envas"], ["Azithral", "Clarithromycin"],
    ["Ibuprofen", "Nepra D"], ["Disprin", "Ecosprin AV"], ["Asthalin", "Ascoril LS"],
  ])("links a reaction to %s with %s", (allergy, name) => {
    const drug = findDrug(name)?.drug;
    expect(allergyTargets(allergy).some((target) => drug?.classes.includes(target))).toBe(true);
  });
});

it("still confirms a less common medicine when it was heard in a recording", () => {
  expect(["Dolo 650", "Pan D", "Metformin"].every(isEverydayMedicine)).toBe(true);
  expect(["Methotrexate", "Clonazepam", "Clobazam", "Tiova", "Nepra D", "Pantop"].some(isEverydayMedicine)).toBe(false);
});

describe("finding a medicine", () => {
  it.each(["Wysolone 10 mg", "Tab Wysolone 10", "Levipil 500", "Concor 2.5", "Glycomet 500 SR"])("knows %s", (name) => {
    expect(findDrug(name)?.exact).toBe(true);
  });

  it.each(["Concor 5 T", "Augmentin 625 Duo", "Wysolone Plus"])("doesn't take %s for the plain one", (name) => {
    expect(findDrug(name)?.exact).toBe(false);
  });

  it("finds the combination when its ending comes after the strength", () => {
    expect(findDrug("Telma 40 H")?.drug.ingredients).toEqual(["telmisartan", "hydrochlorothiazide"]);
  });

  it.each(["Cefadroxil", "Celecoxib", "Sumatriptan", "Digoxin"])("leaves %s unlisted, so the doctor is still asked", (name) => {
    expect(findDrug(name)).toBeNull();
  });
});
