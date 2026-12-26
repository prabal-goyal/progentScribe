import { describe, expect, it } from "vitest";
import { dosesPerDay } from "../frequency";
import { numbersIn } from "../numbers";
import { droppedEndingProblem, evidenceProblem, frequencyProblem, nameProblem } from "./evidence";

describe("numbersIn", () => {
  it.each([
    ["Dolo six fifty", 650],
    ["Augmentin six twenty five", 625],
    ["chhe sau pachas", 650],
    ["BP one forty by ninety", 140],
    ["ek hazaar", 1000],
    ["bukhar 100 point 4", 100.4],
    ["पांच दिन", 5],
    ["४० mg", 40],
    ["500mg", 500],
    ["8.2", 8.2],
    ["paanchwa mahina", 5],
    ["saadhe teen din", 3.5],
    ["saadhe saat sau", 750],
    ["sava sau", 125],
    ["पौने दो सौ", 175],
    ["साढ़े चार सौ", 450],
    ["डेढ़ गोली", 1.5],
    ["दो हज़ार", 2000],
    ["सातवां दिन", 7],
  ])("reads %s", (text, expected) => {
    expect(numbersIn(text)).toContain(expected);
  });

  it("does not confuse fifteen with fifty", () => {
    expect(numbersIn("fifteen")).not.toContain(50);
  });
});

describe("dosesPerDay", () => {
  it.each([
    ["1-0-1", 2],
    ["TDS", 3],
    ["BD", 2],
    ["subah shaam", 2],
    ["morning and night", 2],
    ["din mein do baar", 2],
    ["raat ko ek goli", 1],
    ["every 6 hours", 4],
    ["har chhe ghante mein", 4],
    ["every eight hours", 3],
    ["हर बारह घंटे", 2],
    ["every few hours", null],
    ["सुबह शाम", 2],
    ["दिन में तीन बार", 3],
    ["once daily", 1],
    ["din mein chaar se zyada nahi", 4],
    ["दिन में दो से ज़्यादा नहीं", 2],
    ["not more than four in a day", 4],
    ["din mein ek subah ek shaam", 2],
    ["do din mein ek", 1 / 2],
    ["le lijiye", null],
    ["on waking", 1],
    ["after breakfast and dinner", 2],
    ["in the morning after breakfast", 1],
    ["after food", null],
    ["once weekly, on Sundays only", 1 / 7],
    ["weekly once", 1 / 7],
    ["har hafte", 1 / 7],
    ["hafte mein ek baar", 1 / 7],
    ["हफ्ते में सिर्फ़ एक दिन", 1 / 7],
    ["twice a week", 2 / 7],
    ["हफ़्ते में दो बार", 2 / 7],
    ["har mangalwar aur shukrawar", 2 / 7],
    ["every other day", 1 / 2],
    ["ek din chhod ke", 1 / 2],
    ["twice daily for a week", 2],
    ["subah shaam, Monday se", 2],
    ["roz ek, Sunday tak", 1],
    ["do hafte mein ek baar", 1 / 14],
    ["once every two weeks", 1 / 14],
    ["15 din mein ek baar", 1 / 15],
    ["पंद्रह दिन में एक बार", 1 / 15],
    ["every 3 days", 1 / 3],
    ["once a month", 1 / 30],
    ["mahine mein ek baar", 1 / 30],
    ["once daily for a month", 1],
    ["ek din mein do baar", 2],
    ["subah ek, das din tak", 1],
  ])("reads %s", (text, expected) => {
    expect(dosesPerDay(text)).toBe(expected);
  });
});

describe("evidence", () => {
  it("ignores punctuation and case", () => {
    expect(evidenceProblem({ value: "650", quote: "dolo 500 nahi 650" }, "Dolo 500... nahi, 650.")).toBeNull();
  });

  it("ignores digits that are part of a name", () => {
    expect(evidenceProblem({ value: "HbA1c 8.2", quote: "HbA1c 8.2" }, "HbA1c 8.2 hai")).toBeNull();
    expect(evidenceProblem({ value: "Vitamin B12 180", quote: "B12 150" }, "B12 150 hai")).not.toBeNull();
  });

  it("rejects a number missing from the quote", () => {
    expect(evidenceProblem({ value: "7 days", quote: "paanch din" }, "paanch din lena")).not.toBeNull();
  });

  it.each([
    ["92,000", "92 hazaar"], ["1,50,000", "dedh lakh"], ["0.25 mg", "zero point two five"], ["0.05", "zero point zero five"],
    ["30 minutes", "aadha ghanta"], ["90 minutes", "dedh ghante"], ["Since 9:30", "साढ़े नौ बजे"], ["At 8:45", "paune nau baje"],
    ["In 1 month", "mahine bhar baad"], ["1 week", "हफ्ते भर में"], ["Weight 58 kg", "atthavan kilo"], ["28 to 30 days", "attaees tees din"], ["Age 26", "chhabbees saal"], ["BP 142", "एक सौ बयालीस"],
    ["100.4", "hundred point four"], ["0.25 mg", "a quarter milligram"],
  ])("accepts %s for %s", (value, quote) => {
    expect(evidenceProblem({ value, quote }, quote)).toBeNull();
  });

  it.each([
    ["5 mg", "zero point five"], ["0.5 mg", "zero point two five"], ["25 mg", "zero point two five"], ["2.5 mg", "zero point two five"],
    ["9,200", "92 hazaar"], ["92", "92,000"], ["60 minutes", "aadha ghanta"], ["30 tablets", "aadha ghanta"], ["At 9:15", "साढ़े नौ बजे"],
    ["2 months", "mahine bhar baad"], ["1 month", "agle mahine"], ["52", "bayalis"], ["38", "attaees"], ["42", "bayasi"], ["50 ml", "पंद्रह"], ["2.5 mg", "a quarter milligram"],
  ])("still questions %s for %s", (value, quote) => {
    expect(evidenceProblem({ value, quote }, quote)).not.toBeNull();
  });

  it("rejects part of a word as proof", () => {
    expect(evidenceProblem({ value: "Pan", quote: "pan" }, "panch din")).not.toBeNull();
  });

  it("rejects a frequency that disagrees with the quote", () => {
    expect(frequencyProblem({ value: "3 times daily", quote: "subah shaam" }, "subah shaam")).not.toBeNull();
  });

  it.each(["hafte mein ek baar", "har Somvar", "हफ्ते में एक दिन", "ek din chhod ke"])(
    "rejects a daily dose when the doctor said %s",
    (quote) => {
      expect(frequencyProblem({ value: "Once daily", quote }, quote)).not.toBeNull();
    },
  );

  it.each([
    ["Dolo", "डोलो"],
    ["Augmentin", "ऑगमेंटिन"],
    ["Pan", "पैन"],
    ["Ondem", "ओन्डेम"],
    ["Colchicine", "कोल्चिसिन"],
    ["Montair LC", "मोंटेयर एलसी"],
    ["Zerodol SP", "ज़ीरोडोल एस पी"],
    ["Pan D", "पैन डी"],
    ["Uprise D3", "अपराइज़ डी थ्री"],
  ])("accepts %s for %s", (value, quote) => {
    expect(nameProblem({ value, quote }, `${quote} लेना`)).toBeNull();
  });

  it("flags a name that was changed", () => {
    expect(nameProblem({ value: "Olmezest", quote: "Olvance" }, "Olvance lena")).not.toBeNull();
    expect(nameProblem({ value: "Crocin", quote: "डोलो" }, "डोलो लेना")).not.toBeNull();
  });

  it.each([
    ["Telma AM", "टेल्मा एच"], ["Telma H", "टेल्मा"], ["Zerodol P", "ज़ीरोडोल एसपी"], ["Zerodol SP", "ज़ीरोडोल पी"],
    ["Montair", "मोनोसेफ"], ["Uprise D3", "अपराइज़ डी टू"], ["Uprise D3", "अपराइज़"], ["Cetirizine", "कोल्चिसिन"],
  ])("still questions %s for %s", (value, quote) => {
    expect(nameProblem({ value, quote }, quote)).not.toBeNull();
  });

  it.each([
    ["Telma", "Telma", "Telma H 40 subah"],
    ["Telma", "Telma H 40", "Telma H 40 subah"],
    ["Telma", "Telma 40", "Telma 40 H subah"],
    ["Telma", "टेल्मा", "टेल्मा एच 40 सुबह"],
    ["Montair", "Montair", "Montair L C raat ko"],
    ["Zerodol", "ज़ीरोडोल", "ज़ीरोडोल एस पी लेना"],
    ["Newbrand", "Newbrand", "Newbrand Forte do baar"],
    ["Newbrand", "Newbrand", "Newbrand plus 650 lena"],
    ["Metolar", "Metolar", "Metolar XR 25 ek"],
    ["Newbrand", "Newbrand", "Newbrand AT 50 subah"],
    ["Newbrand", "Newbrand", "Newbrand AT at night"],
  ])("notices a dropped ending: %s from %s in %s", (value, quote, transcript) => {
    expect(nameProblem({ value, quote }, transcript)).not.toBeNull();
  });

  it.each([
    ["Telma H", "Telma H 40", "Telma H 40 subah"],
    ["Telma H", "टेल्मा एच", "टेल्मा एच 40"],
    ["Montair LC", "Montair LC", "Montair LC raat ko"],
    ["Dolo", "Dolo 650", "Dolo 650 OD paanch din"],
    ["Dolo", "Dolo", "Dolo plus Cetzine likh raha hoon"],
    ["Dolo", "Dolo", "Dolo do din, haan ji"],
    ["Dolo", "Dolo", "Dolo at night for 3 days"],
    ["Dolo", "Dolo 650", "Dolo 650 mg at bedtime"],
    ["Dolo", "डोलो", "डोलो जी सुबह लेना"],
    ["Dolo", "डोलो", "डोलो के बाद पानी"],
    ["Drotin", "Drotin 80", "Drotin DS nahi, simple Drotin 80 lena"],
  ])("stays quiet when nothing was dropped: %s from %s in %s", (value, quote, transcript) => {
    expect(droppedEndingProblem({ value, quote }, transcript)).toBeNull();
  });

  it("accepts a single dose tonight, but not a repeating one", () => {
    const problem = (quote: string) => frequencyProblem({ value: "Single dose", quote }, quote);
    expect(problem("aaj raat ek")).toBeNull();
    expect(problem("subah shaam")).not.toBeNull();
    expect(problem("har Sunday")).not.toBeNull();
  });
});
