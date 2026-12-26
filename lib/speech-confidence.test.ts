import { expect, it } from "vitest";
import { unclearWords } from "./speech-confidence";

const bytes = (text: string) => [...new TextEncoder().encode(text)];

it("returns whole words that contain an unsure part", () => {
  const letters = bytes(" डोलो");
  const tokens = [
    { token: "Take", bytes: bytes("Take"), logprob: -0.01 },
    { token: " �", bytes: letters.slice(0, 5), logprob: -0.02 },
    { token: "�", bytes: letters.slice(5), logprob: -0.9 },
    { token: " 650.", bytes: bytes(" 650."), logprob: 0 },
  ];
  expect(unclearWords(tokens)).toEqual(["डोलो"]);
});
