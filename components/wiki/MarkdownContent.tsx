/**
 * BitRaiz
 *
 * Responsabilidade:
 *   Renderizador Markdown restrito para conteúdos internos da Wiki, Recursos,
 *   Laboratórios, Projetos e Materiais de Espaços.
 */

import type { ReactNode } from "react";

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("../")
  ) {
    return !trimmed.startsWith("//");
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

const INLINE_PATTERN = new RegExp(
  "(`[^`]+`|\\*\\*[^*]+\\*\\*|\\*[^*\\n]+\\*|\\[[^\\]]+\\]\\([^)]+\\))",
  "g",
);
const LINK_PATTERN = new RegExp("^\\[([^\\]]+)\\]\\(([^)]+)\\)\$");
const HTTP_PATTERN = new RegExp("^https?:\\/\\/", "i");
const TABLE_SEP_PATTERN = new RegExp("^:?-{3,}:?\$");
const HR_PATTERN = new RegExp("^(-{3,}|\\*{3,})\$");
const IMAGE_PATTERN = new RegExp("^!\\[([^\\]]*)\\]\\(([^)]+)\\)\$");
const HEADING_PATTERN = new RegExp("^(#{1,4})\\s+(.+)\$");
const ORDERED_LIST_PATTERN = new RegExp("^\\d+\\.\\s");
const BLOCK_BOUNDARY_PATTERN = new RegExp(
  "^(#{1,4})\\s|^- |^\\d+\\.\\s|^> |^```|^!\\[|^(-{3,}|\\*{3,})$",
);

/**
 * Converte texto inline com suporte a:
 * - `código`
 * - **negrito**
 * - *itálico*
 * - [texto](url)
 */
function renderInline(text: string): ReactNode[] {
  const parts = text.split(INLINE_PATTERN);

  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }

    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    if (
      part.startsWith("*") &&
      part.endsWith("*") &&
      part.length > 2 &&
      !part.startsWith("**")
    ) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }

    const link = part.match(LINK_PATTERN);
    if (link) {
      const [, label, href] = link;
      if (!isSafeHref(href)) {
        return label;
      }
      const isExternal = HTTP_PATTERN.test(href.trim());
      return (
        <a
          key={index}
          href={href.trim()}
          {...(isExternal
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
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
  return cells.every((cell) => TABLE_SEP_PATTERN.test(cell));
}

/** Gera um id seguro para âncoras a partir do texto do título. */
function slugifyHeading(text: string): string {
  return text
    .toLocaleLowerCase("pt-PT")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// -----------------------------------------------------------------------------
// Componente
// -----------------------------------------------------------------------------

type MarkdownContentProps = {
  source: string;
};

export default function MarkdownContent({ source }: MarkdownContentProps) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const nodes: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    // Linha vazia
    if (!line.trim()) {
      index++;
      continue;
    }

    // Separador horizontal (--- ou ***)
    if (HR_PATTERN.test(line.trim())) {
      nodes.push(<hr key={index} />);
      index++;
      continue;
    }

    // Imagem isolada: ![alt](url)
    const image = line.match(IMAGE_PATTERN);
    if (image) {
      const [, alt, src] = image;
      if (isSafeHref(src)) {
        nodes.push(
          <figure className="mdFigure" key={index}>
            {/* eslint-disable-next-line @next/next/no-img-element -- [MarkdownContent.tsx] motivo: imagens de Markdown com URL arbitrária do autor, sem domínio configurável no next.config | rever quando: limitar domínios de imagem ou passar para next/image com allowlist */}
            <img src={src.trim()} alt={alt} loading="lazy" decoding="async" />
            {alt ? <figcaption>{alt}</figcaption> : null}
          </figure>,
        );
      }
      index++;
      continue;
    }

    // Bloco de código ```linguagem ... ```
    if (line.startsWith("```")) {
      const language = line.slice(3).trim();
      const code = new Array<string>();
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
        const rows = new Array<string[]>();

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
            className="tableWrap"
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

    // Título H1–H4
    const heading = line.match(HEADING_PATTERN);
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
      const items = new Array<string>();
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
    if (ORDERED_LIST_PATTERN.test(line)) {
      const items = new Array<string>();
      while (index < lines.length && ORDERED_LIST_PATTERN.test(lines[index])) {
        items.push(lines[index].replace(ORDERED_LIST_PATTERN, ""));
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
      const quote = new Array<string>();
      while (index < lines.length && lines[index].startsWith("> ")) {
        quote.push(lines[index].slice(2));
        index++;
      }
      nodes.push(
        <blockquote key={index}>{renderInline(quote.join(" "))}</blockquote>,
      );
      continue;
    }

    // Parágrafo
    const paragraph: string[] = [line];
    index++;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !BLOCK_BOUNDARY_PATTERN.test(lines[index])
    ) {
      paragraph.push(lines[index]);
      index++;
    }
    nodes.push(<p key={index}>{renderInline(paragraph.join(" "))}</p>);
  }

  return <div className="prose">{nodes}</div>;
}
