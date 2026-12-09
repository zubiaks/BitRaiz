import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Contraste WCAG 2.2.
 *
 * Um tema claro é fácil de escrever e difícil de acertar: as cores de marca
 * que funcionam sobre fundo escuro são ilegíveis sobre branco. Este teste lê
 * as variáveis de `app/temas.css` e verifica os pares que aparecem como
 * texto, para o tema claro não voltar a partir sem ninguém dar por isso.
 */

const CSS = readFileSync(join(process.cwd(), "app/temas.css"), "utf8");

/** Extrai as variáveis de um bloco cujo seletor começa por `selector`. */
function varsFor(selector: string): Record<string, string> {
  const start = CSS.indexOf(selector);
  if (start === -1) throw new Error(`Bloco não encontrado: ${selector}`);
  const open = CSS.indexOf("{", start);
  const close = CSS.indexOf("}", open);
  const block = CSS.slice(open + 1, close);

  const out: Record<string, string> = {};
  for (const match of block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) {
    out[match[1]] = match[2];
  }
  return out;
}

function luminance(hex: string): number {
  const channels = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const LIGHT = varsFor(':root[data-theme="light"]');

// Pares texto/fundo que a interface usa mesmo.
const TEXT_ON_BACKGROUND = [
  "text",
  "muted",
  "subtle",
  "link",
  "brand",
  "resources",
  "labs",
  "projects",
  "community",
  "spaces",
  "danger",
  "success",
] as const;

describe("app/temas.css — contraste do tema claro", () => {
  it("o bloco do tema claro define as cores essenciais", () => {
    for (const key of ["bg", "surface", "text", "muted", "border"]) {
      expect(LIGHT[key], `--${key} em falta`).toBeTruthy();
    }
  });

  it.each(TEXT_ON_BACKGROUND)(
    "--%s sobre --bg passa AA para texto normal (4.5:1)",
    (name) => {
      const colour = LIGHT[name];
      expect(colour, `--${name} em falta`).toBeTruthy();
      const ratio = contrast(colour, LIGHT.bg);
      expect(
        ratio,
        `--${name} (${colour}) sobre --bg (${LIGHT.bg}) = ${ratio.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("o texto principal sobre a superfície passa AA", () => {
    expect(contrast(LIGHT.text, LIGHT.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(LIGHT.muted, LIGHT.surface)).toBeGreaterThanOrEqual(4.5);
  });
});
