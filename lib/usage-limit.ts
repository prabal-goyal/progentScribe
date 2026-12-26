/** Generous enough for several reviewers behind one office connection. */
const PER_VISITOR = { limit: 40, windowMs: 10 * 60 * 1000 };
/** Keeps one server under roughly $3 a day at the measured cost per draft. */
const PER_SERVER = { limit: 500, windowMs: 24 * 60 * 60 * 1000 };

interface Counter {
  count: number;
  resetsAt: number;
}

/**
 * Counts live in this server's memory, so several servers each keep their own.
 * This stops casual overuse. OpenAI's spending limit is the real ceiling.
 */
export function createUsageLimiter() {
  const visitors = new Map<string, Counter>();
  let total: Counter = { count: 0, resetsAt: 0 };

  return function isAllowed(visitor: string, now = Date.now()): boolean {
    for (const [key, counter] of visitors) {
      if (counter.resetsAt <= now) visitors.delete(key);
    }
    if (total.resetsAt <= now) total = { count: 0, resetsAt: now + PER_SERVER.windowMs };
    const counter = visitors.get(visitor) ?? { count: 0, resetsAt: now + PER_VISITOR.windowMs };
    if (counter.count >= PER_VISITOR.limit || total.count >= PER_SERVER.limit) return false;
    counter.count += 1;
    total.count += 1;
    visitors.set(visitor, counter);
    return true;
  };
}

const isAllowed = createUsageLimiter();

/** A ready 429 response, or null when the request may continue. */
export function usageLimitResponse(request: Request): Response | null {
  // Vercel sets this header itself, so a visitor can't choose their own value.
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (isAllowed(visitor)) return null;
  return Response.json(
    { error: "This demo has reached its usage limit. Nothing was lost; please try again later." },
    { status: 429 },
  );
}
