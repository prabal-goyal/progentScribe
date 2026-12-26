export const MAX_RECORDING_SECONDS = 5 * 60;

/** Vercel rejects request bodies above 4.5 MB, so stop safely below it. */
export const MAX_AUDIO_BYTES = 4_000_000;

/** Clear speech, with five minutes staying near 2.4 MB. */
export const AUDIO_BITS_PER_SECOND = 64_000;

const EXTENSION_BY_TYPE: Record<string, string> = {
  "audio/webm": "webm",
  "audio/mp4": "mp4",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
};

/** OpenAI identifies audio by its file extension. Null means unsupported. */
export function audioExtension(mimeType: string): string | null {
  return EXTENSION_BY_TYPE[mimeType.split(";")[0].trim().toLowerCase()] ?? null;
}

export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${String(totalSeconds % 60).padStart(2, "0")}`;
}
