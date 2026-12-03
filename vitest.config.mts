// Unit tests for the front-end rules engine in src/lib (Vitest, a dev-only package the owner
// approved on 3 Dec 2026). Run with `npm test`.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
