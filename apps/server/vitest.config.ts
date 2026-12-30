import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Tests share one Postgres database per run, so files run one at a time.
    fileParallelism: false,
  },
});
