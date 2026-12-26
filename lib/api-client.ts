import { z } from "zod";
import { extractedNoteSchema, toNote, type Note } from "./note-schema";

const failureSchema = z.object({ error: z.string() });

async function post<T>(url: string, init: RequestInit, schema: z.ZodType<T>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, method: "POST" });
  } catch {
    throw new Error("No connection. Nothing was lost; please try again.");
  }
  const body: unknown = await response.json().catch(() => null);
  const success = schema.safeParse(body);
  if (response.ok && success.success) return success.data;
  const failure = failureSchema.safeParse(body);
  throw new Error(
    failure.success ? failure.data.error : "Something went wrong. Nothing was lost; please try again.",
  );
}

export async function requestNote(transcript: string): Promise<Note> {
  const { note } = await post(
    "/api/extract",
    { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transcript }) },
    z.object({ note: extractedNoteSchema }),
  );
  return toNote(note);
}

const speechSchema = z.object({ transcript: z.string(), unclearWords: z.array(z.string()) });

export type Speech = z.infer<typeof speechSchema>;

export async function requestTranscript(audio: Blob): Promise<Speech> {
  const form = new FormData();
  form.append("audio", audio, "visit");
  return post("/api/transcribe", { body: form }, speechSchema);
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
