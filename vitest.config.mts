import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules", ".next", "dist"],
    passWithNoTests: true,
    // Limita a concorrência de workers para evitar esgotamento de memória/CPU
    // (e crashes intermitentes no hook pre-push) sem partilhar estado global
    // entre ficheiros de teste.
    maxWorkers: 4,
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
