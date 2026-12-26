import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { EXTRACTION_PROMPT } from "./extraction-prompt";
import { extractedNoteSchema, type ExtractedNote } from "./note-schema";

export type ExtractionModel = "gpt-6.2-sol" | "gpt-6-luna";

const DEFAULT_MODEL: ExtractionModel = "gpt-6.2-sol";
const REQUEST_TIMEOUT_MS = 50_000;

export class ExtractionError extends Error {}

export interface Extraction {
  note: ExtractedNote;
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
}

export async function extractNote(
  transcript: string,
  model: ExtractionModel = DEFAULT_MODEL,
): Promise<Extraction> {
  const openai = new OpenAI({ timeout: REQUEST_TIMEOUT_MS, maxRetries: 1 });
  const response = await openai.responses.parse({
    model,
    reasoning: { effort: "low" },
    store: false,
    input: [
      { role: "system", content: EXTRACTION_PROMPT },
      { role: "user", content: transcript },
    ],
    text: { format: zodTextFormat(extractedNoteSchema, "consultation_note") },
  });

  if (response.status === "incomplete") {
    throw new ExtractionError(
      `Incomplete response: ${response.incomplete_details?.reason ?? "unknown reason"}`,
    );
  }
  if (!response.output_parsed) {
    throw new ExtractionError("The model refused or returned no structured note");
  }
  return {
    note: response.output_parsed,
    inputTokens: response.usage?.input_tokens ?? 0,
    cachedTokens: response.usage?.input_tokens_details?.cached_tokens ?? 0,
    outputTokens: response.usage?.output_tokens ?? 0,
  };
}
