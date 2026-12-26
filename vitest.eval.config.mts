import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

process.loadEnvFile(".env.local");

/** Calls the real model, so it costs money and is kept out of `pnpm test`. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { include: ["evals/**/*.eval.ts"], testTimeout: 60_000, maxConcurrency: 8 },
});
