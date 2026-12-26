import type OpenAI from "openai";
import { normalise } from "./text";

/** Below this, test recordings often had the word wrong. */
const MIN_CONFIDENCE = 0.8;

type SpokenToken = OpenAI.Audio.Transcription.Logprob;

/** Joins tokens into words and returns those the speech model was unsure about. */
export function unclearWords(tokens: SpokenToken[]): string[] {
  const words: { bytes: number[]; confidence: number }[] = [];
  for (const { token = "", bytes, logprob = 0 } of tokens) {
    if (words.length === 0 || /^\s/.test(token)) words.push({ bytes: [], confidence: 1 });
    const word = words[words.length - 1];
    // One Hindi letter can span two tokens, so decode only complete words.
    word.bytes.push(...(bytes ?? new TextEncoder().encode(token)));
    word.confidence = Math.min(word.confidence, Math.exp(logprob));
  }
  const unclear = words
    .filter((word) => word.confidence < MIN_CONFIDENCE)
    .map((word) => normalise(new TextDecoder().decode(new Uint8Array(word.bytes))))
    .filter((word) => word !== "");
  return [...new Set(unclear)];
}
