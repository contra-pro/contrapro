import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
// Offline checks must not load framework/Vite .env files or real provider credentials.
export default defineConfig({ envDir: false, test: { environment: "node", include: ["src/**/*.test.{ts,tsx}"],
  execArgv: [...process.execArgv, "--require", fileURLToPath(new URL("../../scripts/ui-review/isolate.cjs", import.meta.url))],
} });
