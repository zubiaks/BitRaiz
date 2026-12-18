import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    isolate: false,
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules", ".next", "dist"],
    passWithNoTests: true,
  },
  resolve: {
    alias: {
      "@": resolve(process.cwd(), "."),
      // Os loaders importam `server-only` (guard de runtime do Next). Nos
      // testes não há bundler do Next, por isso aponta-se para um stub vazio.
      "server-only": resolve(process.cwd(), "tests/stubs/server-only.ts"),
    },
  },
});
