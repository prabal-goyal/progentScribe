import { z } from "zod";

export const MAX_TRANSCRIPT_LENGTH = 15_000;

const MISSING_TEXT = "Add the conversation first.";

export const extractRequestSchema = z.object(
  {
    transcript: z
      .string(MISSING_TEXT)
      .trim()
      .min(1, MISSING_TEXT)
      .max(
        MAX_TRANSCRIPT_LENGTH,
        `The conversation is too long. The limit is ${MAX_TRANSCRIPT_LENGTH.toLocaleString("en-IN")} characters.`,
      ),
  },
  MISSING_TEXT,
);
