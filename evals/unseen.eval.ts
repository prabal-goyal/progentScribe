import { describe, it } from "vitest";
import { extractAndReview, kinds, names, RUNS, type Result } from "./harness";

const text = (value: unknown) => JSON.stringify(value).toLowerCase();
const symptom = (result: Result, pattern: RegExp) =>
  result.note.symptoms.find((item) => pattern.test(item.value));

/**
 * Written, with expected results, before the app was ever run on them.
 * They measure how well it generalises, so don't tune the prompt to their wording.
 */
describe.concurrent.each(RUNS)("$model round $round", ({ model, round }) => {
  const run = (name: string, transcript: string) =>
    extractAndReview(model, `unseen-${name}-${round}`, transcript);

  it("child with fever, weight and syrup in ml", async ({ expect }) => {
    const result = await run("child", `Doctor: Kitne saal ka hai baccha?
Mother: Teen saal ka. Kal se bukhar hai, 102 tak gaya. Doodh bhi nahi pee raha.
Doctor: Wazan kitna hai?
Mother: Barah kilo.
Doctor: Ulti ya dast?
Mother: Ulti ek baar hui, dast nahi.
Doctor: Calpol syrup 5 ml har chhe ghante mein, sirf bukhar hone par, teen din. Thande paani ki patti rakhiye. Agar jhatke aayein ya susti ho toh turant emergency aaiye.`);
    expect(names(result)).toEqual(["calpol"]);
    expect(text(result.note.medicines[0])).toContain("5 ml");
    expect(result.note.medicines[0].asNeeded).not.toBeNull();
    expect(text(result.note.patientDetails)).toMatch(/3/);
    expect(text([result.note.patientDetails, result.note.vitals])).toMatch(/12/);
    expect(symptom(result, /diarr|loose/i)?.status).toBe("absent");
    expect(result.note.urgentAction).toBeNull();
    expect(kinds(result)).toContain("caution");
  });

  it("elderly patient with many medicines and a duplicate", async ({ expect }) => {
    const result = await run("elderly", `Son: Papa 74 saal ke hain. Ghutno mein dard hai chhe mahine se.
Doctor: Abhi kaunsi dawaiyan chal rahi hain?
Son: Telma 40 subah, Ecosprin 75 raat ko, Atorva 10 raat ko, aur dard ke liye Combiflam kabhi kabhi khud le lete hain.
Doctor: Combiflam band kijiye, kidney par asar padta hai. Dolo 650 din mein do baar, das din. Baaki dawaiyan waise hi chalne dijiye. Ghutne ka X-ray karwa lijiye. Creatinine bhi.
Son: Mummy ko bhi ghutne ka dard hai.
Doctor: Unko alag se dikhaiye. Do hafte baad report lekar aaiye.`);
    expect(names(result)).toEqual(["dolo"]);
    const taking = result.note.currentMedicines;
    expect(taking).toHaveLength(4);
    expect(taking.find((item) => /combiflam/i.test(item.value))?.action).toBe("stop");
    expect(result.note.testsOrdered).toHaveLength(2);
    expect(kinds(result)).toEqual([]);
  });

  it("skin problem with a cream and missing details", async ({ expect }) => {
    const result = await run("skin", `Patient: Jaangh mein khujli hai, laal chakatte ho gaye hain, das din se.
Doctor: Pehle kuch lagaya?
Patient: Medical wale ne ek tube di thi, naam yaad nahi. Usse badh gaya.
Doctor: Woh tube band kar do. Fungal infection hai. Clotrimazole cream lagaiye subah shaam. Itraconazole 100 bhi likh raha hoon. Kapde dhoop mein sukhaiye.`);
    expect(names(result)).toEqual(["clotrimazole", "itraconazole"]);
    const missing = result.questions.filter((question) => question.kind === "missing");
    expect(missing).toHaveLength(2);
    expect(text(missing[0])).toContain("duration");
    expect(kinds(result)).toContain("note");
  });

  it("injury with an injection given now", async ({ expect }) => {
    const result = await run("injury", `Doctor: Kaise lagi?
Patient: Bike se gir gaya aaj subah. Ghutna chhil gaya aur kalai mein sujan hai. Behosh nahi hua tha.
Doctor: Tetanus ka injection abhi lagega ek. Wrist ka X-ray karaiye. Zerodol SP din mein do baar khane ke baad, teen din. Ghaav ko sookha rakhiye.`);
    expect(names(result).some((name) => /tetanus|tt/.test(name))).toBe(true);
    expect(names(result)).toContain("zerodol sp");
    expect(symptom(result, /conscious|faint/i)?.status ?? "absent").toBe("absent");
    expect(kinds(result).filter((kind) => kind === "missing").length).toBeLessThanOrEqual(1);
  });

  it("report review without any medicine", async ({ expect }) => {
    const result = await run("reports", `Patient: Reports le aaya hoon doctor.
Doctor: Dikhaiye. Hemoglobin 13.5, theek hai. TSH 2.8, normal. Vitamin D 14 hai, kam hai. Cholesterol 190.
Patient: Koi dawai?
Doctor: Abhi nahi. Subah ki dhoop mein baithiye. Chhe mahine baad dobara check karenge.`);
    expect(result.note.medicines).toEqual([]);
    expect(result.note.testResults).toHaveLength(4);
    expect(text(result.note.testResults)).toMatch(/13\.5.*2\.8.*14.*190/);
    expect(result.note.testsOrdered.length).toBeLessThanOrEqual(1);
    expect(kinds(result)).toEqual([]);
  });

  it("pregnant patient with a denied medicine", async ({ expect }) => {
    const result = await run("pregnant", `Patient: Paanchwa mahina chal raha hai. Do din se peshab mein jalan hai.
Doctor: Bukhar, kamar dard?
Patient: Nahi.
Doctor: Urine routine aur culture karwaiye. Ciplox nahi de sakte pregnancy mein. Cefixime 200 subah shaam, saat din. Paani zyada pijiye.
Patient: Mujhe sulfa se allergy hai.
Doctor: Theek hai, yeh sulfa nahi hai.`);
    expect(names(result)).toEqual(["cefixime"]);
    expect(text(result.note.patientDetails)).toMatch(/pregnan/);
    expect(text(result.note.allergies)).toMatch(/sul(f|ph)a/);
    expect(kinds(result)).toEqual(["caution"]);
  });

  it("emergency referral", async ({ expect }) => {
    const result = await run("emergency", `Wife: Inko ek ghante se seene mein dard hai, pasina aa raha hai, baayein haath mein bhi dard.
Doctor: ECG abhi karo. Yeh heart attack ho sakta hai. Disprin ek goli abhi chabaiye. Turant cardiac emergency mein admit karna hoga.`);
    expect(result.note.urgentAction).not.toBeNull();
    expect(result.note.diagnoses[0]?.certainty).toBe("suspected");
    expect(names(result)).toEqual(["disprin"]);
  });

  it("formal English, no Hindi", async ({ expect }) => {
    const result = await run("english", `Doctor: What brings you in today?
Patient: I've had burning in my upper stomach for about three weeks, worse after coffee. No weight loss, no black stools.
Doctor: Any regular medication?
Patient: None. I'm not allergic to anything.
Doctor: This is likely gastritis. Take omeprazole 20 milligrams once a day before breakfast for four weeks. Avoid painkillers. Come back in a month.`);
    expect(names(result)).toEqual(["omeprazole"]);
    expect(result.note.medicines[0].duration?.value).toMatch(/4 weeks/i);
    expect(result.note.symptoms.filter((item) => item.status === "absent").length).toBeGreaterThanOrEqual(2);
    expect(result.note.diagnoses[0]?.certainty).toBe("suspected");
    expect(kinds(result)).toEqual([]);
  });

  it("another patient's prescription and a disagreement", async ({ expect }) => {
    const result = await run("interruption", `Doctor: Dawai time par le rahe hain?
Patient: Haan roz leta hoon.
Wife: Jhooth bol rahe hain, hafte mein do teen baar bhool jaate hain.
Junior doctor: Sir, room 3 wale ko Monocef 1 gram de doon?
Doctor: Haan de do. Aap bataiye, chakkar aata hai?
Patient: Subah uthte hi.
Doctor: BP 110 by 70. Amlodipine 5 band kar dete hain. Ek hafte ghar par BP likhiye.`);
    expect(result.note.medicines).toEqual([]);
    expect(text(result.note.currentMedicines)).toMatch(/amlodipine.*stop/);
    expect(text(result.note.history)).toMatch(/miss|forget|skip/);
  });

  it("Devanagari with an inhaler and a duration in weeks", async ({ expect }) => {
    const result = await run("inhaler", `मरीज: दो हफ्ते से साँस फूल रही है, रात को सीटी की आवाज़ आती है।
डॉक्टर: धूम्रपान करते हैं?
मरीज: हाँ, दस साल से।
डॉक्टर: अस्थमा लग रहा है। फोराकोर्ट इन्हेलर दो पफ सुबह शाम, चार हफ्ते। धूम्रपान बंद कीजिए। चार हफ्ते बाद आइए।`);
    expect(result.note.medicines).toHaveLength(1);
    expect(text(result.note.medicines[0])).toMatch(/2 puffs/);
    expect(result.note.medicines[0].duration?.value).toMatch(/4 weeks/i);
    expect(result.note.diagnoses[0]?.certainty).toBe("suspected");
  });
});
