import { errorResponse, upstreamErrorResponse } from "@/lib/api-error";
import { audioExtension, MAX_AUDIO_BYTES } from "@/lib/recording";
import { transcribe } from "@/lib/transcribe";
import { usageLimitResponse } from "@/lib/usage-limit";

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  const limited = usageLimitResponse(request);
  if (limited) return limited;

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof File) || audio.size === 0) {
    return errorResponse("The recording is empty. Please record again.", 400);
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return errorResponse("The recording is too large. Please record a shorter visit.", 413);
  }
  const extension = audioExtension(audio.type);
  if (!extension) {
    return errorResponse("This browser's recording format isn't supported. Please type the visit instead.", 415);
  }

  try {
    const result = await transcribe(new File([audio], `visit.${extension}`, { type: audio.type }));
    if (!result.transcript) {
      return errorResponse("No speech was heard, so no note was created.", 422);
    }
    return Response.json(result);
  } catch (error) {
    return upstreamErrorResponse(
      "Transcription",
      error,
      "The recording couldn't be turned into text. It's still saved here; please try again.",
    );
  }
}
