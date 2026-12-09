/**
 * Camada Zero
 *
 * Responsabilidade:
 *   Renderizador Markdown restrito para conteúdos internos da Wiki, Recursos,
 *   Laboratórios e Projetos. Suporta:
 *   - Código inline e blocos de código com linguagem.
 *   - Negrito (**texto**).
 *   - Ligações internas e externas (externas abrem em nova aba).
 *   - Imagens (![alt](url)) com lazy loading.
 *   - Tabelas com cabeçalho e separador.
 *   - Títulos H1–H4 com âncoras geradas.
 *   - Listas não ordenadas (-) e ordenadas (1.).
 *   - Citações (>).
 *   - Parágrafos.
 *
 * Dependências:
 *   - react (ReactNode)
 *   - ./MarkdownContent.module.css
 *
 * Utilizado por:
 *   - app/wiki/[...slug]/page.tsx
 *   - app/recursos/[...slug]/page.tsx
 *   - app/laboratorios/[...slug]/page.tsx
 */

import type { ReactNode } from "react";

import styles from "./MarkdownContent.module.css";

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/**
 * Converte texto inline com suporte a:
 * - `código`
 * - **negrito**
 * - [texto](url)
 */
function renderInline(text: string): ReactNode[] {
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(pattern);

  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }

    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      const isExternal = /^https?:\/\//.test(href);
      return (
        <a
          key={index}
          href={href}
          {...(isExternal ? { target: "_blank", rel: "noreferrer" } : {})}
        >
          {label}
        </a>
      );
    }

    return part;
  });
}

/** Divide uma linha de tabela Markdown em células. */
function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

/** Verifica se a linha é um separador de tabela (ex.: | --- | :---: |). */
function isTableSeparator(cells: string[]): boolean {
  return cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

/** Gera um id seguro para âncoras a partir do texto do título. */
function slugifyHeading(text: string): string {
  return (
    text
      .toLocaleLowerCase("pt-PT")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      // Um hífen do título fica como `--`: é o que `rehype-slug` gera
      // (`## Artigo 1 — Objeto` → `#artigo-1--objeto`), e os índices dos
      // documentos legais já usam essa forma.
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/(^-|-$)/g, "")
  );
}

// -----------------------------------------------------------------------------
// Componente
// -----------------------------------------------------------------------------

type MarkdownContentProps = {
  source: string;
};

export default function MarkdownContent({ source }: MarkdownContentProps) {
  const lines = source.split(/\r?\n/);
  const nodes: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    // Linha vazia
    if (!line.trim()) {
      index++;
      continue;
    }

    // Imagem isolada: ![alt](url)
    const image = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (image) {
      const [, alt, src] = image;
      nodes.push(
        <figure className={styles.figure} key={index}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} loading="lazy" decoding="async" />
          <figcaption>{alt}</figcaption>
        </figure>,
      );
      index++;
      continue;
    }

    // Bloco de código ```linguagem ... ```
    if (line.startsWith("```")) {
      const language = line.slice(3).trim();
      const code: string[] = [];
      index++;
      while (index < lines.length && !lines[index].startsWith("```")) {
        code.push(lines[index]);
        index++;
      }
      nodes.push(
        <pre key={index}>
          <code data-language={language || undefined}>{code.join("\n")}</code>
        </pre>,
      );
      index++;
      continue;
    }

    // Tabela: cabeçalho + separador + linhas
    if (line.includes("|") && index + 1 < lines.length) {
      const header = parseTableCells(line);
      const separator = parseTableCells(lines[index + 1]);

      if (
        header.length > 1 &&
        header.length === separator.length &&
        isTableSeparator(separator)
      ) {
        index += 2;
        const rows: string[][] = [];

        while (
          index < lines.length &&
          lines[index].includes("|") &&
          lines[index].trim()
        ) {
          rows.push(parseTableCells(lines[index]));
          index++;
        }

        nodes.push(
          <div
            className={styles.tableWrap}
            tabIndex={0}
            role="region"
            aria-label={`Tabela: ${header.join(", ")}`}
            key={index}
          >
            <table>
              <thead>
                <tr>
                  {header.map((cell, i) => (
                    <th key={i} scope="col">
                      {renderInline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci}>{renderInline(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }
    }

    // Título H1–H4 (H1 usado pelos documentos legais, cujo título
    // vem do próprio Markdown).
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      const id = slugifyHeading(text);
      const Tag = `h${level}` as "h1" | "h2" | "h3" | "h4";

      nodes.push(
        <Tag id={id} key={index}>
          {renderInline(text)}
        </Tag>,
      );
      index++;
      continue;
    }

    // Lista não ordenada
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (index < lines.length && lines[index].startsWith("- ")) {
        items.push(lines[index].slice(2));
        index++;
      }
      nodes.push(
        <ul key={index}>
          {items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Lista ordenada
    if (/^\d+\.\s/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\d+\.\s/.test(lines[index])) {
        items.push(lines[index].replace(/^\d+\.\s/, ""));
        index++;
      }
      nodes.push(
        <ol key={index}>
          {items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Citação
    if (line.startsWith("> ")) {
      const quote: string[] = [];
      while (index < lines.length && lines[index].startsWith("> ")) {
        quote.push(lines[index].slice(2));
        index++;
      }
      nodes.push(
        <blockquote key={index}>{renderInline(quote.join(" "))}</blockquote>,
      );
      continue;
    }

    // Parágrafo (linhas consecutivas até encontrar outro bloco)
    const paragraph: string[] = [line];
    index++;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^(#{2,4})\s|^- |^\d+\.\s|^> |^```|^!\[/.test(lines[index])
    ) {
      paragraph.push(lines[index]);
      index++;
    }
    nodes.push(<p key={index}>{renderInline(paragraph.join(" "))}</p>);
  }

  return <div className={styles.content}>{nodes}</div>;
}
