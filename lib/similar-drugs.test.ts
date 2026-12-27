import { describe, expect, it } from "vitest";
import { findDrug, listedDrugNames } from "./drugs";
import { similarDrugNames } from "./similar-drugs";

describe("suggesting a medicine for a name we don't know", () => {
  it.each([
    ["Vicoril", "Wikoryl"], ["Wykoril", "Wikoryl"], ["Nepradi", "Nepra D"], ["Voviran", "Voveran"],
    ["Montec", "Montek"], ["Ecospirin", "Ecosprin"], ["Augmenten", "Augmentin"], ["Combi flam", "Combiflam"],
    ["Zerodal SP", "Zerodol SP"], ["Pandi", "Pan D"], ["Rezo", "Razo"], ["Tilma H", "Telma H"],
    ["Ecospirin AV", "Ecosprin AV"], ["Omnakortil", "Omnacortil"], ["Telmikaind H", "Telmikind H"],
  ])("offers for %s the medicine %s", (heard, expected) => {
    expect(similarDrugNames(heard)).toContain(expected);
  });

  it("offers every medicine that sounds the same", () => {
    expect(similarDrugNames("Nepradi")).toEqual(expect.arrayContaining(["Nepra D", "Napra D"]));
  });

  it.each(["Tilma H", "Tilmah", "Tilma A", "Vicoril D", "Vicoril 500"])("never drops the ending of %s", (heard) => {
    expect(similarDrugNames(heard)).not.toContain("Telma");
    expect(similarDrugNames(heard)).not.toContain("Wikoryl");
  });

  it.each(["Dolo", "Telma 40", "Telma XYZ"])("offers nothing for %s, which we already know", (heard) => {
    expect(similarDrugNames(heard)).toEqual([]);
  });

  it.each(["Zyntrofex", "Olvance", "Cefadroxil", "Celecoxib", "Digoxin", "Sumatriptan", "", "A"])("offers nothing for %s", (heard) => {
    expect(similarDrugNames(heard)).toEqual([]);
  });

  it("keeps an ending that sounds like the end of the name", () => {
    expect(similarDrugNames("Ofloks OZ")).toEqual(["Oflox OZ"]);
    expect(similarDrugNames("Levocit AM")).toEqual([]);
    expect(similarDrugNames("Nepro di")).toContain("Nepra D");
  });

  it.each([["Amikas", "Mox"], ["Suzithrocin", "Cetirizine"]])("doesn't offer for %s the distant %s", (heard, distant) => {
    expect(similarDrugNames(heard)).not.toContain(distant);
  });

  it("only offers names that can be looked up", () => {
    const offered = listedDrugNames().flatMap((name) => similarDrugNames(name.replace(/[aeiou]/, "")));
    expect(offered.filter((name) => !findDrug(name)?.exact)).toEqual([]);
  });
});
