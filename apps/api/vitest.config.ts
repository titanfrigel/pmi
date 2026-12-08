import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/server.ts", "src/testing/**", "src/**/*.test.ts"],
      reporter: ["text-summary", "lcov"],
    },
  },
});
