import { mkdirSync, writeFileSync } from "node:fs";
import { reviewNote, type Question } from "@/lib/checks/review";
import { extractNote, type ExtractionModel } from "@/lib/extract";
import { toNote, type Note } from "@/lib/note-schema";

const MODELS: ExtractionModel[] = ["gpt-6-luna", "gpt-6.2-sol"];
const ROUNDS = Number(process.env.EVAL_ROUNDS ?? 1);
export const RUNS = MODELS.flatMap((model) =>
  Array.from({ length: ROUNDS }, (_, index) => ({ model, round: index + 1 })),
);
const OUTPUT_FOLDER = "evals/output";
MODELS.forEach((model) => mkdirSync(`${OUTPUT_FOLDER}/${model}`, { recursive: true }));

export interface Result {
  note: Note;
  questions: Question[];
  mentions: string[];
}

export async function extractAndReview(model: ExtractionModel, name: string, transcript: string): Promise<Result> {
  const startedAt = performance.now();
  const { note: extracted, ...tokens } = await extractNote(transcript, model);
  const seconds = (performance.now() - startedAt) / 1000;
  const note = toNote(extracted);
  const result = { note, ...reviewNote(note, transcript) };
  writeFileSync(
    `${OUTPUT_FOLDER}/${model}/${name}.json`,
    JSON.stringify({ seconds, ...tokens, transcript, ...result }, null, 2),
  );
  return result;
}

export const kinds = (result: Result) => result.questions.map((question) => question.kind);
export const names = (result: Result) => result.note.medicines.map((item) => item.name.value.toLowerCase());

