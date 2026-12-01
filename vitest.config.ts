import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/database/**/*.test.ts"],
    testTimeout: 20000,
  },
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
});
