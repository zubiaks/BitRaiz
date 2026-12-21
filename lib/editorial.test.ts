import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createEditorialLoader,
  type BlogEntry,
  type ReviewEntry,
} from "./editorial";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function writeMarkdown(dir: string, filename: string, content: string): string {
  const filePath = path.join(dir, filename);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
  return filePath;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("lib/editorial — parsing de frontmatter, kind e status", () => {
  it("faz parsing correto de um post de blog e discrimina kind = 'blog'", async () => {
    const dir = makeTempDir("bitraiz-blogs-");
    writeMarkdown(
      dir,
      "notas-linux.md",
      `---
id: blog-notas-linux
kind: blog
slug: notas-linux
title: Notas sobre Linux no dia a dia
description: Resumo curto da experiência.
category: sistema
status: published
publishedAt: 2026-12-20
updatedAt: 2026-12-20
tags: linux, terminal
series_slug: diario-dev
reading_level: intermedio
reading_time_minutes: 5
---

Primeiro parágrafo sem H1 no corpo.
`,
    );

    const loader = createEditorialLoader<BlogEntry>(dir, "blog");

    const entries = await loader.getAll();
    expect(entries).toHaveLength(1);

    const entry = entries[0];
    expect(entry.kind).toBe("blog");
    expect(entry.slug).toEqual(["notas-linux"]);
    expect(entry.title).toBe("Notas sobre Linux no dia a dia");
    expect(entry.category).toBe("sistema");
    expect(entry.status).toBe("published");
    expect(entry.tags).toEqual(["linux", "terminal"]);
    expect(entry.seriesSlug).toBe("diario-dev");
    expect(entry.readingLevel).toBe("intermedio");
  });

  it("faz parsing de uma review com veredito, pontuação, prós e contras (kind = 'review')", async () => {
    const dir = makeTempDir("bitraiz-reviews-");
    writeMarkdown(
      dir,
      "retroarch-120.md",
      `---
id: review-retroarch-120
kind: review
slug: retroarch-120
title: Análise RetroArch 1.20
description: Estável em hardware modesto.
category: software
subject_name: RetroArch 1.20
subject_category: software
verdict: recommended
score: 8.5
score_breakdown: [{"label": "Compatibilidade", "score": 9.0}]
pros: Excelente compatibilidade de cores, Leve em Intel HD Graphics
cons: Menus iniciais algo densos
tested_version: v1.20.0
status: published
publishedAt: 2026-12-21
updatedAt: 2026-12-21
reading_time_minutes: 6
---

Corpo da análise em Markdown.
`,
    );

    const loader = createEditorialLoader<ReviewEntry>(dir, "review");

    const entry = await loader.getBySlug(["retroarch-120"]);
    expect(entry).not.toBeNull();
    expect(entry?.kind).toBe("review");
    expect(entry?.subjectName).toBe("RetroArch 1.20");
    expect(entry?.subjectCategory).toBe("software");
    expect(entry?.verdict).toBe("recommended");
    expect(entry?.score).toBe(8.5);
    expect(entry?.pros).toHaveLength(2);
    expect(entry?.cons).toHaveLength(1);
    expect(entry?.testedVersion).toBe("v1.20.0");
  });

  it("carrega todos os ficheiros do diretório (independentemente de status)", async () => {
    const dir = makeTempDir("bitraiz-status-");

    writeMarkdown(
      dir,
      "pub.md",
      `---
id: blog-pub
kind: blog
slug: artigo-publicado
title: Publicado
description: Visível ao público.
category: software
status: published
publishedAt: 2026-12-21
updatedAt: 2026-12-21
---

Conteúdo visível.
`,
    );

    writeMarkdown(
      dir,
      "draft.md",
      `---
id: blog-draft
kind: blog
slug: artigo-rascunho
title: Rascunho
description: Não filtrado pelo loader.
status: draft
category: sistema
publishedAt: 2026-12-21
updatedAt: 2026-12-21
---

Ainda em escrita.
`,
    );

    const loader = createEditorialLoader<BlogEntry>(dir, "blog");

    const entries = await loader.getAll();
    expect(entries.map((item) => item.slug.join("/"))).toEqual([
      "pub",
      "draft",
    ]);
  });

  it("getBySlug devolve null para slug inexistente", async () => {
    const dir = makeTempDir("bitraiz-missing-");
    const loader = createEditorialLoader<BlogEntry>(dir, "blog");

    expect(await loader.getBySlug(["nao-existe"])).toBeNull();
  });

  it("garante que os ficheiros reais em content/blogs e content/reviews têm delimitador --- e não usam H1 no corpo", () => {
    const roots = [
      path.resolve("content/blogs"),
      path.resolve("content/reviews"),
    ];

    for (const root of roots) {
      if (!fs.existsSync(root)) continue;
      const files = fs.readdirSync(root).filter((name) => name.endsWith(".md"));

      for (const file of files) {
        const raw = fs.readFileSync(path.join(root, file), "utf8");
        expect(raw.startsWith("---\n") || raw.startsWith("---\r\n")).toBe(true);

        const parts = raw.split(/^---\s*$/m);
        expect(parts.length).toBeGreaterThanOrEqual(3);

        const body = parts.slice(2).join("---");
        expect(/^#\s+/m.test(body)).toBe(false);
      }
    }
  });

  it("suporta slugs em subpastas aninhadas e consulta por array de segmentos", async () => {
    const dir = makeTempDir("bitraiz-nested-slugs-");
    writeMarkdown(
      dir,
      "2026/hardware/retro-mini-pc.md",
      `---
id: blog-nested-1
kind: blog
title: Notas sobre mini PC em subpasta
description: Teste de caminho aninhado.
category: hardware
status: published
publishedAt: 2026-12-21
updatedAt: 2026-12-21
reading_level: tecnico
---

Conteúdo de teste em subpasta.
`,
    );

    const loader = createEditorialLoader<BlogEntry>(dir, "blog");
    const all = await loader.getAll();

    expect(
      all.some((item) => item.slug.join("/").endsWith("retro-mini-pc")),
    ).toBe(true);

    const entry = await loader.getBySlug(["2026", "hardware", "retro-mini-pc"]);
    expect(entry).not.toBeNull();
    expect(entry?.title).toBe("Notas sobre mini PC em subpasta");
  });

  it("ignora ou lida sem rebentar com nomes de ficheiro inválidos e slugs inexistentes", async () => {
    const dir = makeTempDir("bitraiz-invalid-filenames-");
    writeMarkdown(
      dir,
      "rascunho sem extensao",
      `---
id: blog-noext
kind: blog
title: Sem extensão
description: Não deve ser tratado como artigo válido.
category: sistema
status: draft
publishedAt: 2026-12-21
updatedAt: 2026-12-21
---

Texto.
`,
    );
    writeMarkdown(
      dir,
      "espacos e acentos !@#.md",
      `---
id: blog-atypical
kind: blog
title: Nome atípico
description: Verifica comportamento sem exceções.
category: sistema
status: draft
publishedAt: 2026-12-21
updatedAt: 2026-12-21
---

Texto.
`,
    );
    writeMarkdown(
      dir,
      "valido.md",
      `---
id: blog-valid
kind: blog
title: Artigo válido
description: Mantém o carregamento estável.
category: sistema
status: draft
publishedAt: 2026-12-21
updatedAt: 2026-12-21
---

Texto válido.
`,
    );

    const loader = createEditorialLoader<BlogEntry>(dir, "blog");

    const all = await loader.getAll();
    expect(all.map((item) => item.title)).toContain("Artigo válido");

    const missing = await loader.getBySlug(["nao-existe"]);
    expect(missing).toBeNull();

    const traversalAttempt = await loader.getBySlug([
      "..",
      "..",
      "etc",
      "passwd",
    ]);
    expect(traversalAttempt).toBeNull();
  });
});
