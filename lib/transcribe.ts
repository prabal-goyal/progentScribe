import OpenAI from "openai";
import { unclearWords } from "./speech-confidence";

const REQUEST_TIMEOUT_MS = 55_000;

const TRANSCRIPTION_PROMPT =
  "A doctor's consultation in an Indian outpatient clinic, in Hindi, English or a mix of both. Write Hindi words in Roman letters. Write medicine names in English and doses as digits.";

/**
 * Common allergy substances only. Brand names are left out on purpose: a hint
 * could turn an unfamiliar brand into a familiar, wrong one.
 */
const ALLERGY_HINTS = [
  "penicillin", "sulfa", "aspirin", "ibuprofen", "paracetamol", "cephalosporin",
  "azithromycin", "ciprofloxacin",
];

export interface SpeechResult {
  transcript: string;
  unclearWords: string[];
}

export async function transcribe(audio: File): Promise<SpeechResult> {
  const openai = new OpenAI({ timeout: REQUEST_TIMEOUT_MS, maxRetries: 1 });
  const transcription = await openai.audio.transcriptions.create({
    model: "gpt-transcribe",
    file: audio,
    languages: ["hi", "en"],
    prompt: TRANSCRIPTION_PROMPT,
    keywords: ALLERGY_HINTS,
    include: ["logprobs"],
    response_format: "json",
  });
  return {
    transcript: transcription.text.trim(),
    unclearWords: unclearWords(transcription.logprobs ?? []),
  };
}
