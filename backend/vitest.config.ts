import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    testTimeout: 30000, // AI responses can take longer than usual, so we increase the timeout to 30 seconds
  },
});