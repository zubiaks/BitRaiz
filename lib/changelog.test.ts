import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import pkg from "@/package.json";

/**
 * CHANGELOG.
 *
 * Um changelog escrito à mão desatualiza-se sempre da mesma maneira: a versão
 * nova sai e não entra, ou entra com títulos que fogem ao formato e deixam de
 * ser reconhecidos por quem o lê ou por uma ferramenta. Estas verificações são
 * as baratas.
 */

const RAW = readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8");
const LINES = RAW.split("\n");

/** `## [0.9.0] — 2026-12-09` */
const VERSION_HEADING = /^## \[(\d+\.\d+\.\d+)\] — (\d{4})-(\d{2})-(\d{2})$/;
/** Keep a Changelog: estes seis e mais nenhum. */
const ALLOWED_SECTIONS = [
  "Acrescentado",
  "Alterado",
  "Mudado",
  "Descontinuado",
  "Removido",
  "Corrigido",
  "Segurança",
];

const headings = LINES.map((line) => line.match(VERSION_HEADING)).filter(
  (match): match is RegExpMatchArray => match !== null,
);

describe("CHANGELOG.md", () => {
  it("a versão de package.json está no topo", () => {
    expect(headings.length).toBeGreaterThan(0);
    expect(headings[0][1]).toBe(pkg.version);
  });

  it("as versões estão por ordem decrescente", () => {
    const versions = headings.map((match) => match[1]);
    const sorted = [...versions].sort((a, b) => {
      const [aMajor, aMinor, aPatch] = a.split(".").map(Number);
      const [bMajor, bMinor, bPatch] = b.split(".").map(Number);
      return bMajor - aMajor || bMinor - aMinor || bPatch - aPatch;
    });
    expect(versions).toEqual(sorted);
  });

  it("não há versões repetidas", () => {
    const versions = headings.map((match) => match[1]);
    expect(new Set(versions).size).toBe(versions.length);
  });

  it("as datas são reais e não estão no futuro", () => {
    for (const [, version, year, month, day] of headings) {
      const date = new Date(`${year}-${month}-${day}T00:00:00Z`);
      expect(date.toISOString().slice(0, 10), version).toBe(
        `${year}-${month}-${day}`,
      );
      expect(date.getTime(), version).toBeLessThanOrEqual(Date.now());
    }
  });

  it("cada versão usa só as secções do Keep a Changelog", () => {
    let current: string | null = null;
    for (const line of LINES) {
      const version = line.match(VERSION_HEADING);
      if (version) current = version[1];
      const section = line.match(/^### (.+)$/);
      if (section && current) {
        expect(ALLOWED_SECTIONS, `${current} · ${section[1]}`).toContain(
          section[1].trim(),
        );
      }
    }
  });

  it("cada versão tem pelo menos uma secção e um item", () => {
    const blocks = RAW.split(/^## /m)
      .slice(1)
      // «Não publicado» pode estar vazio — é o que significa não ter nada.
      .filter(
        (block) =>
          block.startsWith("[") && !block.startsWith("[Não publicado]"),
      );
    for (const block of blocks) {
      const title = block.split("\n")[0];
      expect(block, title).toMatch(/^### /m);
      expect(block, title).toMatch(/^- /m);
    }
  });

  it("cada versão tem ligação ou está marcada como anterior ao git", () => {
    // Uma ligação para uma tag que não existe é um 404; melhor não ter
    // ligação nenhuma e dizê-lo.
    const temNota = RAW.includes("## Antes de 0.5.2");
    const comLigacao = new Set(
      [...RAW.matchAll(/^\[([\d.]+)\]: https:/gm)].map((m) => m[1]),
    );
    for (const [, version] of headings) {
      if (comLigacao.has(version)) continue;
      expect(temNota, `${version} sem ligação e sem nota`).toBe(true);
    }
  });

  it("não escreve contagens que o check já diz", () => {
    // «464 testes» numa nota é uma verdade com prazo de validade curto: o
    // número seguinte torna o texto falso sem ninguém notar.
    const body = RAW.split("## Antes de 0.1.4")[0];
    expect(body).not.toMatch(/\b\d{3,} (testes|páginas)\b/);
  });
});
