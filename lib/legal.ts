/**
 * Documentos legais públicos.
 *
 * Fonte única: `docs/legal/*.md`. As rotas `app/<nome>/page.tsx` apenas
 * renderizam este Markdown — o texto nunca é duplicado em JSX
 * (ver `docs/PRINCIPIOS.md` §3).
 *
 * `docs/` fica fora de `content/` de propósito: é documentação do projeto,
 * não conteúdo editorial da plataforma.
 */

import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

export type LegalDocument = {
  /** Caminho da rota, ex.: `/regulamento`. */
  route: string;
  /** Título visível da página. */
  title: string;
  /** Linha de contexto mostrada acima do título. */
  eyebrow: string;
  /** Nome do ficheiro em `docs/legal/`. */
  file: string;
};

export const LEGAL_DOCUMENTS: Record<string, LegalDocument> = {
  regulamento: {
    route: "/regulamento",
    title: "Regulamento",
    eyebrow: "Documento público",
    file: "REGULAMENTO.md",
  },
  "codigo-de-conduta": {
    route: "/codigo-de-conduta",
    title: "Código de Conduta",
    eyebrow: "Documento público",
    file: "CODIGO-DE-CONDUTA.md",
  },
  "politica-de-privacidade": {
    route: "/politica-de-privacidade",
    title: "Política de Privacidade",
    eyebrow: "Documento público",
    file: "POLITICA-DE-PRIVACIDADE.md",
  },
  "politica-de-cookies": {
    route: "/politica-de-cookies",
    title: "Política de Cookies",
    eyebrow: "Documento público",
    file: "POLITICA-DE-COOKIES.md",
  },
};

const LEGAL_ROOT = path.join(process.cwd(), "docs", "legal");

export const getLegalDocument = cache(
  async (
    key: string,
  ): Promise<{
    meta: LegalDocument;
    content: string;
  } | null> => {
    if (!Object.hasOwn(LEGAL_DOCUMENTS, key)) {
      return null;
    }

    const meta = LEGAL_DOCUMENTS[key];

    try {
      const source = await fs.readFile(
        path.join(LEGAL_ROOT, meta.file),
        "utf8",
      );
      return { meta, content: source.replace(/^\uFEFF/, "").trim() };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return null;
      }

      throw error;
    }
  },
);
