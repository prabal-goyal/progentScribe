import { errorResponse, upstreamErrorResponse } from "@/lib/api-error";
import { extractNote } from "@/lib/extract";
import { extractRequestSchema } from "@/lib/extract-request";
import { usageLimitResponse } from "@/lib/usage-limit";

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  const limited = usageLimitResponse(request);
  if (limited) return limited;

  const body: unknown = await request.json().catch(() => null);
  const parsed = extractRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  try {
    const { note } = await extractNote(parsed.data.transcript);
    if (!note.isConsultation) {
      return errorResponse("This doesn't look like a doctor's consultation, so no note was created.", 422);
    }
    return Response.json({ note });
  } catch (error) {
    return upstreamErrorResponse(
      "Note extraction",
      error,
      "The draft couldn't be created. Your text is safe; please try again.",
    );
  }
}
