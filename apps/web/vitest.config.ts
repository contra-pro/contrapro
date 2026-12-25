import { defineConfig } from "vitest/config";

export default defineConfig({
  // Offline acceptance must not load application credentials from .env files.
  envDir: false,
  test: { environment: "node", include: ["src/**/*.test.{ts,tsx}"],
    // Needs the isolation preload from vitest.offline.config.ts (see the "test" script).
    exclude: ["src/registration/isolated-acceptance.test.ts"] },
});
