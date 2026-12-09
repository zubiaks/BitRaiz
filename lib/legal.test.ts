import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { SITE } from "@/lib/site";

/**
 * Documentos legais.
 *
 * Estes ficheiros são renderizados nas páginas legais, por isso um erro aqui
 * chega ao público. As verificações são as que se esquecem sempre: o nome
 * atual, uma versão em todos, e nenhuma nota de estado a falar de versões
 * que já passaram.
 */

const DIR = join(process.cwd(), "docs/legal");
const FILES = readdirSync(DIR).filter((name) => name.endsWith(".md"));

describe("docs/legal", () => {
  it("há quatro documentos", () => {
    expect(FILES).toHaveLength(4);
  });

  it.each(FILES)("%s usa o nome atual e não o antigo", (file) => {
    const text = readFileSync(join(DIR, file), "utf8");
    // O registo de versões pode nomear a identidade anterior — é o que o
    // registo serve para dizer. O corpo do texto, não.
    const body = text.split("## Registo de versões")[0];
    expect(body).not.toContain("Camada Zero");
    expect(body).not.toContain("camada-zero");
    expect(text).toContain(SITE.name);
  });

  it.each(FILES)("%s declara a versão 1.2 no cabeçalho e no rodapé", (file) => {
    const text = readFileSync(join(DIR, file), "utf8");
    expect(text).toContain("**Versão:** 1.2");
    expect(text).toContain("Versão 1.2**");
  });

  it.each(FILES)("%s tem registo de versões com a entrada 1.2", (file) => {
    const text = readFileSync(join(DIR, file), "utf8");
    expect(text).toContain("## Registo de versões");
    expect(text).toMatch(/\|\s*1\.2\s*\|/);
  });

  it.each(FILES)("%s não anuncia versões que já passaram", (file) => {
    const text = readFileSync(join(DIR, file), "utf8");
    // Uma nota de estado presa a uma versão antiga era verdade e deixou de
    // ser. O registo de versões pode nomear versões antigas — é o que serve
    // para dizer. O corpo do texto, não.
    const body = text.split("## Registo de versões")[0];
    expect(body).not.toMatch(/\bv0\.[0-9]\.[0-9]/);
  });

  it.each(FILES)("%s diz qual é o estado real hoje", (file) => {
    const text = readFileSync(join(DIR, file), "utf8");
    expect(text).toContain("Estado atual");
  });
});
