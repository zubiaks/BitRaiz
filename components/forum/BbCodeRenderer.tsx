"use client";

import Link from "next/link";
import { useId, useState } from "react";
import {
  type BbCodeBlockNode,
  type BbCodeInlineNode,
  parseBbCode,
} from "@/lib/forum/bbcode";

type BbCodeRendererProps = {
  source: string;
  className?: string;
};

function hasInlineContent(nodes: BbCodeInlineNode[]): boolean {
  return nodes.some((node) => {
    switch (node.type) {
      case "text":
        return node.value.trim().length > 0;
      case "link":
      case "image":
        return true;
      case "bold":
      case "italic":
      case "underline":
      case "strike":
      case "color":
        return hasInlineContent(node.children);
    }
  });
}

function hasBlockContent(blocks: BbCodeBlockNode[]): boolean {
  return blocks.some((block) => {
    switch (block.type) {
      case "heading":
        return hasInlineContent(block.children);
      case "hr":
      case "video":
      case "stream":
        return true;
      case "paragraph":
        return hasInlineContent(block.children);
      case "code":
        return block.code.trim().length > 0;
      case "quote":
      case "callout":
      case "spoiler":
        return hasBlockContent(block.blocks);
      case "list":
        return block.items.some((item) => hasBlockContent(item));
      case "table":
        return block.rows.some((row) =>
          row.cells.some((cell) => hasBlockContent(cell.blocks)),
        );
    }
  });
}

function renderInlineNodes(
  nodes: BbCodeInlineNode[],
  keyPrefix: string,
): React.ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-i-${index}`;

    switch (node.type) {
      case "text":
        return node.value;
      case "bold":
        return (
          <strong key={key}>{renderInlineNodes(node.children, key)}</strong>
        );
      case "italic":
        return <em key={key}>{renderInlineNodes(node.children, key)}</em>;
      case "underline":
        return (
          <span key={key} className="underline underline-offset-2">
            {renderInlineNodes(node.children, key)}
          </span>
        );
      case "strike":
        return <del key={key}>{renderInlineNodes(node.children, key)}</del>;
      case "color":
        return (
          <span key={key} style={{ color: node.color }}>
            {renderInlineNodes(node.children, key)}
          </span>
        );
      case "link":
        if (node.external) {
          return (
            <a
              key={key}
              href={node.href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="underline underline-offset-2 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {node.label}
            </a>
          );
        }
        return (
          <Link
            key={key}
            href={node.href}
            className="underline underline-offset-2 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {node.label}
          </Link>
        );
      case "image":
        return (
          <span key={key} className="my-2 block">
            {/* eslint-disable-next-line @next/next/no-img-element -- [BbCodeRenderer.tsx] motivo: imagens [img] de BBCode com URL arbitrária, sem domínio configurável | rever quando: validar allowlist de domínios ou passar para next/image */}
            <img
              src={node.src}
              alt={node.alt}
              width={node.width}
              height={node.height}
              loading="lazy"
              className="max-h-96 max-w-full rounded border border-current/20 object-contain"
            />
          </span>
        );
    }
  });
}

function CodeBlock({
  code,
  language,
  labelId,
}: {
  code: string;
  language?: string;
  labelId: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <figure className="my-3 overflow-hidden rounded border border-current/20 bg-black/5">
      <figcaption className="flex items-center justify-between gap-2 border-b border-current/15 px-3 py-1.5 text-xs font-medium">
        <span id={labelId}>{language ?? "código"}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-live="polite"
          className="rounded border border-current/25 px-2 py-0.5 text-xs hover:bg-current/10 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {copied ? "Copiado" : "Copiar"}
        </button>
      </figcaption>
      <pre
        aria-labelledby={labelId}
        className="overflow-x-auto p-3 font-mono text-xs leading-relaxed"
      >
        <code>{code}</code>
      </pre>
    </figure>
  );
}

function renderBlockNodes(
  blocks: BbCodeBlockNode[],
  keyPrefix: string,
  baseId: string,
): React.ReactNode[] {
  return blocks.map((block, index) => {
    const key = `${keyPrefix}-b-${index}`;

    switch (block.type) {
      case "heading":
        return (
          <h3 key={key} className="mt-4 text-base font-semibold">
            {renderInlineNodes(block.children, key)}
          </h3>
        );
      case "hr":
        return <hr key={key} className="my-3 border-current/20" />;
      case "paragraph":
        return (
          <p key={key} className="whitespace-pre-line leading-relaxed">
            {renderInlineNodes(block.children, key)}
          </p>
        );
      case "quote":
        return (
          <blockquote
            key={key}
            className="my-3 space-y-2 rounded border-l-4 border-current/40 bg-current/5 px-4 py-2.5 text-sm"
          >
            {block.author ? (
              <footer className="text-xs font-semibold opacity-80">
                Citação de {block.author}
              </footer>
            ) : null}
            <div className="space-y-2">
              {renderBlockNodes(block.blocks, `${key}-q`, baseId)}
            </div>
          </blockquote>
        );
      case "callout":
        return (
          <div
            key={key}
            data-callout={block.kind}
            className="my-3 space-y-1.5 rounded border border-current/25 bg-current/5 px-4 py-2.5 text-sm"
          >
            <strong className="text-xs uppercase tracking-wide opacity-80">
              {block.kind}
            </strong>
            <div className="space-y-1.5">
              {renderBlockNodes(block.blocks, `${key}-c`, baseId)}
            </div>
          </div>
        );
      case "code":
        return (
          <CodeBlock
            key={key}
            code={block.code}
            language={block.language}
            labelId={`${baseId}-code-${index}`}
          />
        );
      case "spoiler":
        return (
          <details
            key={key}
            className="my-3 rounded border border-current/20 bg-current/5 px-3 py-2"
          >
            <summary className="cursor-pointer text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2">
              {block.label}
            </summary>
            <div className="mt-2 space-y-2 border-t border-current/15 pt-2 text-sm">
              {renderBlockNodes(block.blocks, `${key}-s`, baseId)}
            </div>
          </details>
        );
      case "list": {
        const ListTag = block.ordered ? "ol" : "ul";
        return (
          <ListTag
            key={key}
            className={
              block.ordered
                ? "my-3 list-decimal space-y-1.5 pl-6 text-sm"
                : "my-3 list-disc space-y-1.5 pl-6 text-sm"
            }
          >
            {block.items.map((itemBlocks, itemIdx) => (
              <li key={`${key}-li-${itemIdx}`} className="space-y-1">
                {renderBlockNodes(itemBlocks, `${key}-li-${itemIdx}`, baseId)}
              </li>
            ))}
          </ListTag>
        );
      }
      case "video":
        return (
          <div key={key} className="my-3">
            <video
              controls
              preload="metadata"
              src={block.src}
              className="max-h-96 max-w-full rounded border border-current/20"
            />
          </div>
        );
      case "stream":
        return (
          <div
            key={key}
            className="my-3 aspect-video w-full overflow-hidden rounded border border-current/20"
          >
            <iframe
              src={block.embedUrl}
              title={`Stream ${block.provider}`}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        );
      case "table":
        return (
          <div key={key} className="my-3 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <tbody>
                {block.rows.map((row, rowIdx) => (
                  <tr key={`${key}-r-${rowIdx}`}>
                    {row.cells.map((cell, cellIdx) => {
                      const CellTag = cell.header ? "th" : "td";
                      return (
                        <CellTag
                          key={`${key}-r-${rowIdx}-c-${cellIdx}`}
                          className="border border-current/20 px-3 py-1.5 text-left align-top"
                        >
                          {renderBlockNodes(
                            cell.blocks,
                            `${key}-r-${rowIdx}-c-${cellIdx}`,
                            baseId,
                          )}
                        </CellTag>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
    }
  });
}

export function BbCodeRenderer({ source, className }: BbCodeRendererProps) {
  const baseId = useId();
  const blocks = parseBbCode(source);

  if (blocks.length === 0 || !hasBlockContent(blocks)) return null;

  return (
    <div className={className ? `space-y-3 ${className}` : "space-y-3"}>
      {renderBlockNodes(blocks, baseId, baseId)}
    </div>
  );
}
