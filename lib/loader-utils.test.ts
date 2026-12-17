/**
 * Testes unitários — `matchesReference` e `shouldIgnoreFile` (lib/loader-utils.ts).
 *
 * Regressão de 0.5.0: a comparação por sufixo fazia `lab-1`
 * corresponder a `lab-11`.
 */

import { describe, it, expect } from "vitest";

import { matchesReference, shouldIgnoreFile } from "@/lib/loader-utils";

describe("matchesReference", () => {
  const slug = ["linux", "laboratorio-001-vm-linux"];
  const id = "lab-linux-001";

  it("aceita o caminho de slug completo", () => {
    expect(matchesReference("linux/laboratorio-001-vm-linux", slug, id)).toBe(
      true,
    );
  });

  it("normaliza barras iniciais/finais e separadores Windows", () => {
    expect(matchesReference("/linux/laboratorio-001-vm-linux/", slug, id)).toBe(
      true,
    );
    expect(matchesReference("linux\\laboratorio-001-vm-linux", slug, id)).toBe(
      true,
    );
  });

  it("aceita o último segmento do slug", () => {
    expect(matchesReference("laboratorio-001-vm-linux", slug, id)).toBe(true);
  });

  it("aceita o id completo", () => {
    expect(matchesReference("lab-linux-001", slug, id)).toBe(true);
  });

  it("aceita o id sem prefixo", () => {
    expect(matchesReference("linux-001", slug, id)).toBe(true);
  });

  it("ignora espaços em volta da referência", () => {
    expect(matchesReference("  lab-linux-001  ", slug, id)).toBe(true);
  });

  it("não aceita prefixos parciais de ids", () => {
    // `lab-1` não pode corresponder a `lab-11` (falso positivo de 0.5.0).
    expect(matchesReference("lab-1", ["x", "lab-11"], "lab-11")).toBe(false);
    expect(matchesReference("lab-linux", slug, id)).toBe(false);
    expect(matchesReference("lab-linux-001-extra", slug, id)).toBe(false);
  });

  it("não aceita sufixos de slug", () => {
    expect(matchesReference("vm-linux", slug, id)).toBe(false);
    expect(matchesReference("linux", slug, id)).toBe(false);
  });

  it("devolve false para referências vazias ou slug vazio", () => {
    expect(matchesReference("", slug, id)).toBe(false);
    expect(matchesReference("   ", slug, id)).toBe(false);
    expect(matchesReference("lab-linux-001", [], id)).toBe(false);
  });

  it("funciona sem id", () => {
    expect(matchesReference("linux/laboratorio-001-vm-linux", slug)).toBe(true);
    expect(matchesReference("lab-linux-001", slug)).toBe(false);
  });
});

describe("shouldIgnoreFile", () => {
  it("ignora README, templates, ficheiros com underscore e ocultos", () => {
    expect(shouldIgnoreFile("README.md")).toBe(true);
    expect(shouldIgnoreFile("readme.md")).toBe(true);
    expect(shouldIgnoreFile("TEMPLATE-ARTIGO.md.txt")).toBe(true);
    expect(shouldIgnoreFile("template-recurso.md")).toBe(true);
    expect(shouldIgnoreFile("_templates")).toBe(true);
    expect(shouldIgnoreFile("_privado.md")).toBe(true);
    expect(shouldIgnoreFile(".DS_Store")).toBe(true);
    expect(shouldIgnoreFile(".gitkeep")).toBe(true);
  });

  it("não ignora conteúdo normal", () => {
    expect(shouldIgnoreFile("dns-explicado.md")).toBe(false);
    expect(shouldIgnoreFile("laboratorio-001-vm-linux.md")).toBe(false);
  });
});
