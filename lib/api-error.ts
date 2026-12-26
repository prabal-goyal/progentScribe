import OpenAI from "openai";

export function errorResponse(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

/** Logs the failure only. Requests may contain health information. */
export function upstreamErrorResponse(task: string, error: unknown, fallback: string): Response {
  const isApiError = error instanceof OpenAI.APIError;
  console.error(`${task} failed`, {
    type: error instanceof Error ? error.name : "Unknown",
    status: isApiError ? error.status : undefined,
    code: isApiError ? error.code : undefined,
  });
  return isApiError && error.status === 429
    ? errorResponse("The AI service isn't accepting requests right now. Nothing was lost; please try again shortly.", 503)
    : errorResponse(fallback, 502);
}
