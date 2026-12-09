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

/**
 * A versão de cada documento. Um documento pode avançar sozinho — foi o que
 * aconteceu à Política de Privacidade na v1.3, quando as contas passaram a
 * existir —, mas a versão tem de bater certo nos três sítios onde aparece.
 *
 * Um documento que não subiu não deve ser arrastado atrás de quem subiu: o
 * Regulamento e o Código de Conduta não têm de mudar só porque a Política de
 * Privacidade mudou. O que este mapa garante é que **a versão escrita no
 * documento é a que o documento declara em todos os sítios** — e que subir um
 * exige editar esta linha, o que é a altura certa para pensar se o texto
 * mudou mesmo.
 */
const VERSIONS: Record<string, string> = {
  "POLITICA-DE-PRIVACIDADE.md": "1.3",
  "REGULAMENTO.md": "1.3",
  "CODIGO-DE-CONDUTA.md": "1.3",
  "POLITICA-DE-COOKIES.md": "1.3",
};

function expectedVersion(file: string): string {
  return VERSIONS[file] ?? "1.0";
}

/** A versão mais alta de todos os documentos — a que o site anuncia. */
function latestVersion(): string {
  return Object.values(VERSIONS).sort((a, b) => {
    const [aMajor, aMinor] = a.split(".").map(Number);
    const [bMajor, bMinor] = b.split(".").map(Number);
    return bMajor - aMajor || bMinor - aMinor;
  })[0];
}

describe("docs/legal", () => {
  it("há quatro documentos", () => {
    expect(FILES).toHaveLength(4);
  });

  it("o mapa de versões cobre todos os documentos", () => {
    // Um documento novo sem linha aqui ficaria sem verificação nenhuma.
    expect(Object.keys(VERSIONS).sort()).toEqual([...FILES].sort());
  });

  it("nenhum documento declara uma versão acima da mais recente", () => {
    const latest = latestVersion();
    for (const [file, version] of Object.entries(VERSIONS)) {
      const [major, minor] = version.split(".").map(Number);
      const [latestMajor, latestMinor] = latest.split(".").map(Number);
      expect(
        major < latestMajor || (major === latestMajor && minor <= latestMinor),
        `${file} está na ${version}, acima da mais recente (${latest})`,
      ).toBe(true);
    }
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

  it.each(FILES)("%s declara a sua versão no cabeçalho e no rodapé", (file) => {
    const text = readFileSync(join(DIR, file), "utf8");
    const version = expectedVersion(file);

    expect(text).toContain(`**Versão:** ${version}`);
    expect(text).toContain(`Versão ${version}**`);
  });

  it.each(FILES)("%s tem registo de versões com a sua versão", (file) => {
    const text = readFileSync(join(DIR, file), "utf8");
    const version = expectedVersion(file);

    expect(text).toContain("## Registo de versões");
    expect(text).toMatch(
      new RegExp(`\\|\\s*${version.replace(".", "\\.")}\\s*\\|`),
    );
  });

  it.each(FILES)("%s não repete versões no registo", (file) => {
    const text = readFileSync(join(DIR, file), "utf8");
    const registry = text.split("## Registo de versões")[1] ?? "";

    const versions = [...registry.matchAll(/^\|\s*(\d+\.\d+)\s*\|/gm)].map(
      (match) => match[1],
    );

    // Duas linhas com a mesma versão são duas verdades sobre o mesmo passo.
    expect(versions.length).toBe(new Set(versions).size);
  });

  it.each(FILES)("%s registou a versão que declara", (file) => {
    const text = readFileSync(join(DIR, file), "utf8");
    const registry = text.split("## Registo de versões")[1] ?? "";
    const versions = [...registry.matchAll(/^\|\s*(\d+\.\d+)\s*\|/gm)].map(
      (match) => match[1],
    );

    expect(versions).toContain(expectedVersion(file));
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
