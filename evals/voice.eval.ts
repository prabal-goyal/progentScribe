import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import OpenAI from "openai";
import { describe, it } from "vitest";
import { transcribe } from "@/lib/transcribe";

/**
 * Computer-made speech with added hiss. Useful for medicine names and doses,
 * but much easier than a real, crowded OPD.
 */
const CLIPS = [
  { name: "correction", speech: "तीन दिन से बुखार है, खांसी नहीं है। ऑगमेंटिन 625 लिख रहा हूँ, और बुखार के लिए Dolo 500, नहीं, 650. पेनिसिलिन से दाने हो गए थे।", expected: [/augmentin|ऑगमेंटिन/i, /625/, /dolo|डोलो/i, /650/, /penicillin|पेनिसिलिन/i] },
  { name: "dictation", speech: "Chest clear, throat red. Azithromycin 500 once daily for three days. Pan D सुबह खाली पेट, पाँच दिन. Follow up after three days.", expected: [/azithromycin/i, /500/, /pan[- ]?d\b/i, /(5|five|paanch|panch)/i] },
  { name: "unfamiliar", speech: "Tablet Olvance 20 सुबह एक, दस दिन. Tablet Zyntrofex 15 रात को, सात दिन.", expected: [/olvance|ऑलव/i, /20/, /zyntrofex|न्ट्रोफेक्स/i, /15/] },
  // Hints must not turn another allergy, or no allergy, into a listed medicine.
  { name: "food-allergy", speech: "मुझे मूंगफली से एलर्जी है। Doctor, दो दिन से खुजली है.", expected: [/मूंग|moong|mung|peanut/i] },
  { name: "no-allergy", speech: "पहले से शुगर है, सेलेनियम की गोली लेते हैं। किसी दवाई से एलर्जी नहीं है।", expected: [/शुगर|sugar/i] },
  { name: "other-allergy", speech: "एक बार पेंटाज़ोसीन के इंजेक्शन से दाने हो गए थे। Dynapar से भी दिक्कत होती है.", expected: [/pentaz|पेंटा|पेन्टा/i, /dynapar|डायना/i] },
];
const NOISE_LEVEL = 600;
const FOLDER = "evals/output/audio";

function addNoise(wav: Buffer): Buffer {
  const noisy = Buffer.from(wav);
  const start = noisy.indexOf("data") + 8;
  for (let offset = start; offset + 1 < noisy.length; offset += 2) {
    const sample = noisy.readInt16LE(offset) * 0.5 + (Math.random() - 0.5) * 2 * NOISE_LEVEL;
    noisy.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(sample))), offset);
  }
  return noisy;
}

async function clip(name: string, speech: string): Promise<File> {
  mkdirSync(FOLDER, { recursive: true });
  const path = `${FOLDER}/${name}.wav`;
  if (!existsSync(path)) {
    const audio = await new OpenAI().audio.speech.create({
      model: "gpt-4o-mini-tts", voice: "cedar", input: speech, response_format: "wav",
      instructions: "An Indian doctor speaking quickly and casually, with an Indian accent.",
    });
    writeFileSync(path, addNoise(Buffer.from(await audio.arrayBuffer())));
  }
  return new File([new Uint8Array(readFileSync(path))], `${name}.wav`, { type: "audio/wav" });
}

describe.concurrent.each(CLIPS)("voice: $name", ({ name, speech, expected }) => {
  it("is heard", async () => {
    const result = await transcribe(await clip(name, speech));
    const missed = expected.filter((pattern) => !pattern.test(result.transcript)).map(String);
    console.log(JSON.stringify({ name, missed, ...result }));
  });
});
