import { expect, it } from "vitest";
import { followUpPhrase, patientPhrases } from "./patient-phrases";

const hindi = (text: string) => patientPhrases(text)?.map((phrase) => phrase.hi).join(", ") ?? null;

it.each([
  ["Twice daily", "दिन में 2 बार"],
  ["3 times a day", "दिन में 3 बार"],
  ["TDS", "दिन में 3 बार"],
  ["1-0-1", "सुबह 1, रात को 1"],
  ["1-1-1-2", "सुबह 1, दोपहर को 1, शाम को 1, रात को 2"],
  ["Every 6 hours", "हर 6 घंटे में"],
  ["Up to 4 times a day", "एक दिन में 4 बार से ज़्यादा नहीं"],
  ["Once a week", "हफ्ते में 1 बार"],
  ["Once weekly, on Sundays only", "हफ्ते में 1 बार, हर रविवार"],
  ["Every Monday and Thursday", "हर सोमवार और गुरुवार"],
  ["Once a week on Friday morning", "हफ्ते में 1 बार, शुक्रवार को, सुबह"],
  ["Once every two weeks", "हर 2 हफ्ते में 1 बार"],
  ["Once a month", "महीने में 1 बार"],
  ["Once nightly", "रात को"],
  ["Single dose, repeat after 2 weeks", "अभी सिर्फ़ 1 बार, फिर 2 हफ्ते बाद 1 बार"],
  ["On waking, on an empty stomach", "सुबह उठते ही, खाली पेट"],
  ["2 tablets in total", "कुल 2 गोली"],
  ["Every other day", "एक दिन छोड़कर"],
  ["Morning and night, after food", "सुबह, रात को, खाने के बाद"],
  ["30 minutes before breakfast", "नाश्ते से 30 मिनट पहले"],
  ["Half tablet", "एक बार में ½ गोली"],
  ["For 2 weeks", "2 हफ्ते तक"],
  ["Only for fever", "सिर्फ़ बुखार होने पर"],
])("turns %s into a fixed sentence", (text, expected) => {
  expect(hindi(text)).toBe(expected);
});

it.each([
  "2-3 times a day",
  "3-5 days",
  "1/2-0-1",
  "1/2 tablet",
  "Not after food",
  "Twice daily, then once daily",
  "Morning or night",
  "Daily except Sunday",
  "Monday to Friday",
  "A month",
  "After food if tolerated",
])("does not translate what it only partly understands: %s", (text) => {
  expect(patientPhrases(text)).toBeNull();
});

it("reads a return visit, but not a conditional one", () => {
  expect(followUpPhrase("Review after one week")?.hi).toBe("1 हफ्ते बाद फिर दिखाएं");
  expect(followUpPhrase("If not better")?.hi).toBe("आराम न मिले तो फिर दिखाएं");
  expect(followUpPhrase("If not better in 3 days")).toBeNull();
  expect(followUpPhrase("In 3 days if fever persists")).toBeNull();
});
