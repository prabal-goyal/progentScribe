import { expect, it } from "vitest";
import { createUsageLimiter } from "./usage-limit";

const MINUTE = 60 * 1000;

it("stops one busy visitor without stopping others, then lets them back", () => {
  const isAllowed = createUsageLimiter();
  for (let index = 0; index < 40; index += 1) expect(isAllowed("a", 0)).toBe(true);
  expect(isAllowed("a", 0)).toBe(false);
  expect(isAllowed("b", 0)).toBe(true);
  expect(isAllowed("a", 10 * MINUTE)).toBe(true);
});

it("stops everyone at the daily total", () => {
  const isAllowed = createUsageLimiter();
  for (let index = 0; index < 500; index += 1) isAllowed(`visitor-${index}`, 0);
  expect(isAllowed("new", MINUTE)).toBe(false);
  expect(isAllowed("new", 24 * 60 * MINUTE)).toBe(true);
});
