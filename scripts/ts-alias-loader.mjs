/**
 * Resolve o alias `@/` e os imports sem extensão para o Node conseguir correr
 * os módulos TypeScript do projeto fora do Next.
 *
 * Existe só para `scripts/db-migrate.mjs`. Não entra no build nem no browser.
 */

import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

const CANDIDATES = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

function firstExisting(base) {
  for (const suffix of CANDIDATES) {
    const candidate = `${base}${suffix}`;
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

/**
 * Síncrono de propósito: é o que `registerHooks` exige, e `register` aceita.
 * Quando nada casa, devolve-se o resultado do hook seguinte.
 */
export function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const target = firstExisting(path.join(ROOT, specifier.slice(2)));
    if (target) return { url: pathToFileURL(target).href, shortCircuit: true };
  }

  // `server-only` é um guard de runtime do Next que não existe fora dele.
  if (specifier === "server-only") {
    return {
      url: pathToFileURL(path.join(ROOT, "tests/stubs/server-only.ts")).href,
      shortCircuit: true,
    };
  }

  // Imports relativos sem extensão: `./migrate` -> `./migrate.ts`.
  if (specifier.startsWith(".") && !path.extname(specifier)) {
    const parent = context.parentURL ? new URL(context.parentURL) : null;
    if (parent) {
      const base = path.join(path.dirname(parent.pathname), specifier);
      const target = firstExisting(base);
      if (target)
        return { url: pathToFileURL(target).href, shortCircuit: true };
    }
  }

  return nextResolve(specifier, context);
}
