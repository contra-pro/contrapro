import { defineConfig } from "vitest/config";

export default defineConfig({
  // Offline acceptance must not load application credentials from .env files.
  envDir: false,
  test: { environment: "node", include: ["src/**/*.test.{ts,tsx}"] },
});
