import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  resolve: { alias: { "@content": at("./content"), "@": at("./src"), "server-only": at("./tests/empty.ts") } },
  test: { globalSetup: process.argv.some((a) => a.includes("tests/unit")) ? [] : ["./tests/integration/server.ts"], include: ["tests/**/*.test.ts"], testTimeout: 30_000, hookTimeout: 60_000 },
});
