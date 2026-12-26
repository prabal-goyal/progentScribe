import { expect, it } from "vitest";
import { extractRequestSchema } from "./extract-request";

it.each([[null], [{}], [{ transcript: "  " }]])("explains what is missing for %j", (body) => {
  const result = extractRequestSchema.safeParse(body);
  expect(result.error?.issues[0].message).toBe("Add the conversation first.");
});
