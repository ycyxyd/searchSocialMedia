import { defineConfig } from "vitest/config";

// Unit tests for pure server-side modules (no Wasp runtime needed): npx vitest run -c vitest.server.config.ts
export default defineConfig({ test: { include: ["src/mobile/**/*.test.ts", "src/namecheck/**/*.test.ts"], environment: "node" } });
