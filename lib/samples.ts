export interface Sample {
  patient: { name: string; age: number; ageUnit: "years"; gender: "Female" | "Male" };
  transcript: string;
}

/** All invented. No real patient data. */
export const SAMPLES: Sample[] = [
  {
    patient: { name: "Ramesh Kumar", age: 52, ageUnit: "years", gender: "Male" },
    transcript: `Doctor: Bataiye, kya hua?
Wife: Inko teen din se bukhar hai, gala bhi kharab hai.
Patient: Khansi nahi hai. Kamzori bahut hai.
Doctor: Koi purani bimari?
Patient: Sugar hai. Ek goli leta hoon, subah.
Nurse: Sir, bed 4 ki report.
Doctor: Throat infection hai. Augmentin 625 likh raha hoon, aur bukhar ke liye Dolo 500... nahi, 650.
Wife: Doctor sahab, pehle ek baar penicillin se inko daane ho gaye the.
Doctor: Theek hai, dawai le lijiye. Aaram kijiye.`,
  },
  {
    patient: { name: "Neha Sharma", age: 27, ageUnit: "years", gender: "Female" },
    transcript: `Doctor: Haan ji, boliye.
Patient: Do din se naak beh rahi hai aur chheenk aa rahi hai. Bukhar nahi hai.
Doctor: Kisi dawai se allergy?
Patient: Nahi, koi allergy nahi.
Doctor: Chest clear hai, throat normal. Common cold hai. Cetirizine 10 mg raat ko ek goli, paanch din. Garam paani pijiye. Theek na ho toh paanch din baad dikhaiye.`,
  },
  {
    patient: { name: "Suresh Patel", age: 58, ageUnit: "years", gender: "Male" },
    transcript: `Doctor: Sugar kaisi chal rahi hai?
Patient: Metformin 500 subah shaam le raha hoon. Papa ko bhi sugar thi.
Doctor: HbA1c 8.2 aaya hai, BP 140 by 90. Metformin 500 se badha kar 1000 kar dete hain, subah shaam khane ke baad, teen mahine. Woh BP wali purani goli band kar do. Telma 40 roz subah ek, teen mahine. Kidney function test karwa lijiye. Ek mahine baad aaiye.`,
  },
  {
    patient: { name: "Kavita Devi", age: 41, ageUnit: "years", gender: "Female" },
    transcript: `डॉक्टर: क्या तकलीफ है?
मरीज: कल से पेट में दर्द और उल्टी हो रही है। दस्त नहीं है।
डॉक्टर: एसिडिटी लग रही है। पैन 40 सुबह खाली पेट, सात दिन। उल्टी हो तभी ओन्डेम 4 लेना। तीन दिन बाद दिखाना।`,
  },
];
