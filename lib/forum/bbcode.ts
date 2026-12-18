export type BbCodeInlineNode =
  | { type: "text"; value: string }
  | { type: "bold"; children: BbCodeInlineNode[] }
  | { type: "italic"; children: BbCodeInlineNode[] }
  | { type: "underline"; children: BbCodeInlineNode[] }
  | { type: "strike"; children: BbCodeInlineNode[] }
  | { type: "color"; color: string; children: BbCodeInlineNode[] }
  | { type: "link"; href: string; label: string; external: boolean }
  | { type: "image"; src: string; alt: string };

export type BbCodeBlockNode =
  | { type: "paragraph"; children: BbCodeInlineNode[] }
  | { type: "quote"; author?: string; blocks: BbCodeBlockNode[] }
  | { type: "code"; language?: string; code: string }
  | { type: "spoiler"; label: string; blocks: BbCodeBlockNode[] }
  | { type: "list"; ordered: boolean; items: BbCodeBlockNode[][] };

const MAX_NESTING_DEPTH = 6;
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const LANG_RE = /^[a-zA-Z0-9_-]{1,20}$/;

function normaliseNewlines(input: string): string {
  return input.replace(/\r\n?/g, "\n");
}

function sanitiseUrl(raw: string): { href: string; external: boolean } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { href: trimmed.slice(0, 300), external: false };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { href: parsed.toString().slice(0, 300), external: true };
    }
  } catch {
    return null;
  }

  return null;
}

function sanitiseColor(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : null;
}

function stripOuterQuotes(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim() || undefined;
  }
  return trimmed || undefined;
}

function parseInline(source: string, depth = 0): BbCodeInlineNode[] {
  if (!source) return [];
  if (depth >= MAX_NESTING_DEPTH) {
    return [{ type: "text", value: source }];
  }

  const nodes: BbCodeInlineNode[] = [];
  let cursor = 0;

  while (cursor < source.length) {
    const openIdx = source.indexOf("[", cursor);
    if (openIdx === -1) {
      nodes.push({ type: "text", value: source.slice(cursor) });
      break;
    }

    if (openIdx > cursor) {
      nodes.push({ type: "text", value: source.slice(cursor, openIdx) });
    }

    const closeBracketIdx = source.indexOf("]", openIdx + 1);
    if (closeBracketIdx === -1) {
      nodes.push({ type: "text", value: source.slice(openIdx) });
      break;
    }

    const tagRaw = source.slice(openIdx + 1, closeBracketIdx).trim();
    const eqIdx = tagRaw.indexOf("=");
    const tagName = (
      eqIdx === -1 ? tagRaw : tagRaw.slice(0, eqIdx)
    ).toLowerCase();
    const tagArg = eqIdx === -1 ? undefined : tagRaw.slice(eqIdx + 1);

    if (
      tagName === "b" ||
      tagName === "i" ||
      tagName === "u" ||
      tagName === "s" ||
      tagName === "color" ||
      tagName === "url" ||
      tagName === "img"
    ) {
      const closeTag = `[/${tagName}]`;
      const closeIdx = source
        .toLowerCase()
        .indexOf(closeTag, closeBracketIdx + 1);
      if (closeIdx === -1) {
        nodes.push({
          type: "text",
          value: source.slice(openIdx, closeBracketIdx + 1),
        });
        cursor = closeBracketIdx + 1;
        continue;
      }

      const inner = source.slice(closeBracketIdx + 1, closeIdx);

      if (tagName === "b") {
        nodes.push({ type: "bold", children: parseInline(inner, depth + 1) });
      } else if (tagName === "i") {
        nodes.push({ type: "italic", children: parseInline(inner, depth + 1) });
      } else if (tagName === "u") {
        nodes.push({
          type: "underline",
          children: parseInline(inner, depth + 1),
        });
      } else if (tagName === "s") {
        nodes.push({ type: "strike", children: parseInline(inner, depth + 1) });
      } else if (tagName === "color") {
        const hex = sanitiseColor(tagArg);
        const children = parseInline(inner, depth + 1);
        nodes.push(
          hex
            ? { type: "color", color: hex, children }
            : { type: "text", value: inner },
        );
      } else if (tagName === "url") {
        const target = sanitiseUrl(stripOuterQuotes(tagArg) ?? inner);
        if (target) {
          const label = inner.trim() || target.href;
          nodes.push({
            type: "link",
            href: target.href,
            label,
            external: target.external,
          });
        } else {
          nodes.push({ type: "text", value: inner });
        }
      } else if (tagName === "img") {
        const argValue = stripOuterQuotes(tagArg);
        const innerTarget = sanitiseUrl(inner);
        const argTarget = argValue ? sanitiseUrl(argValue) : null;

        if (innerTarget) {
          nodes.push({
            type: "image",
            src: innerTarget.href,
            alt: argValue ?? "Imagem anexada no fórum",
          });
        } else if (argTarget) {
          nodes.push({
            type: "image",
            src: argTarget.href,
            alt: inner.trim() || "Imagem anexada no fórum",
          });
        } else {
          nodes.push({ type: "text", value: inner });
        }
      }

      cursor = closeIdx + closeTag.length;
      continue;
    }

    nodes.push({
      type: "text",
      value: source.slice(openIdx, closeBracketIdx + 1),
    });
    cursor = closeBracketIdx + 1;
  }

  return nodes;
}

function findMatchingCloseTag(
  source: string,
  startIdx: number,
  tagName: string,
): number {
  const lower = source.toLowerCase();
  const openPrefix = `[${tagName}`;
  const closeTag = `[/${tagName}]`;
  let depth = 1;
  let cursor = startIdx;

  while (cursor < source.length) {
    const nextOpen = lower.indexOf(openPrefix, cursor);
    const nextClose = lower.indexOf(closeTag, cursor);

    if (nextClose === -1) return -1;

    if (nextOpen !== -1 && nextOpen < nextClose) {
      const charAfter = lower[nextOpen + openPrefix.length];
      if (charAfter === "]" || charAfter === "=") {
        const endOpen = lower.indexOf("]", nextOpen + openPrefix.length);
        if (endOpen !== -1) {
          depth += 1;
          cursor = endOpen + 1;
          continue;
        }
      }
      cursor = nextOpen + openPrefix.length;
      continue;
    }

    depth -= 1;
    if (depth === 0) return nextClose;
    cursor = nextClose + closeTag.length;
  }

  return -1;
}

function parseListItems(rawList: string, depth: number): BbCodeBlockNode[][] {
  const parts = rawList.split(/\[\*\]/g);
  const items: BbCodeBlockNode[][] = [];

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    items.push(parseBbCode(trimmed, depth + 1));
  }

  return items;
}

export function parseBbCode(input: string, depth = 0): BbCodeBlockNode[] {
  const source = normaliseNewlines(input);
  if (!source.trim()) return [];
  if (depth >= MAX_NESTING_DEPTH) {
    return [{ type: "paragraph", children: [{ type: "text", value: source }] }];
  }

  const blocks: BbCodeBlockNode[] = [];
  let textBuffer = "";
  let cursor = 0;

  const flushParagraph = () => {
    const trimmed = textBuffer.trim();
    textBuffer = "";
    if (!trimmed) return;
    const paragraphs = trimmed.split(/\n{2,}/);
    for (const p of paragraphs) {
      if (!p.trim()) continue;
      const children = parseInline(p, depth + 1);
      const hasContent = children.some(
        (node) => node.type !== "text" || node.value.trim().length > 0,
      );
      if (hasContent) {
        blocks.push({ type: "paragraph", children });
      }
    }
  };

  while (cursor < source.length) {
    const openIdx = source.indexOf("[", cursor);
    if (openIdx === -1) {
      textBuffer += source.slice(cursor);
      break;
    }

    textBuffer += source.slice(cursor, openIdx);
    const closeBracketIdx = source.indexOf("]", openIdx + 1);
    if (closeBracketIdx === -1) {
      textBuffer += source.slice(openIdx);
      break;
    }

    const tagRaw = source.slice(openIdx + 1, closeBracketIdx).trim();
    const eqIdx = tagRaw.indexOf("=");
    const tagName = (
      eqIdx === -1 ? tagRaw : tagRaw.slice(0, eqIdx)
    ).toLowerCase();
    const tagArg = eqIdx === -1 ? undefined : tagRaw.slice(eqIdx + 1);

    if (
      tagName === "code" ||
      tagName === "quote" ||
      tagName === "spoiler" ||
      tagName === "list"
    ) {
      const closeIdx = findMatchingCloseTag(
        source,
        closeBracketIdx + 1,
        tagName,
      );
      if (closeIdx === -1) {
        textBuffer += source.slice(openIdx, closeBracketIdx + 1);
        cursor = closeBracketIdx + 1;
        continue;
      }

      flushParagraph();
      const inner = source.slice(closeBracketIdx + 1, closeIdx);

      if (tagName === "code") {
        const lang =
          tagArg && LANG_RE.test(tagArg.trim()) ? tagArg.trim() : undefined;
        blocks.push({
          type: "code",
          language: lang,
          code: inner.replace(/^\n|\n$/g, ""),
        });
      } else if (tagName === "quote") {
        blocks.push({
          type: "quote",
          author: stripOuterQuotes(tagArg),
          blocks: parseBbCode(inner, depth + 1),
        });
      } else if (tagName === "spoiler") {
        blocks.push({
          type: "spoiler",
          label: stripOuterQuotes(tagArg) ?? "Mostrar spoiler",
          blocks: parseBbCode(inner, depth + 1),
        });
      } else if (tagName === "list") {
        const ordered =
          tagArg?.trim() === "1" || tagArg?.trim().toLowerCase() === "decimal";
        blocks.push({
          type: "list",
          ordered,
          items: parseListItems(inner, depth),
        });
      }

      cursor = closeIdx + `[/${tagName}]`.length;
      continue;
    }

    textBuffer += source.slice(openIdx, closeBracketIdx + 1);
    cursor = closeBracketIdx + 1;
  }

  flushParagraph();
  return blocks;
}

function inlineToPlainText(nodes: BbCodeInlineNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "text":
          return node.value;
        case "link":
          return node.label;
        case "image":
          return node.alt;
        case "bold":
        case "italic":
        case "underline":
        case "strike":
        case "color":
          return inlineToPlainText(node.children);
      }
    })
    .join("");
}

export function bbcodeToPlainText(input: string): string {
  const blocks = parseBbCode(input);
  const parts: string[] = [];

  for (const block of blocks) {
    switch (block.type) {
      case "paragraph":
        parts.push(inlineToPlainText(block.children));
        break;
      case "code":
        parts.push(block.code);
        break;
      case "quote":
      case "spoiler":
        parts.push(bbcodeToPlainTextFromBlocks(block.blocks));
        break;
      case "list":
        for (const item of block.items) {
          parts.push(bbcodeToPlainTextFromBlocks(item));
        }
        break;
    }
  }

  return parts.join(" ").replace(/\s+/g, " ").trim();
}

function bbcodeToPlainTextFromBlocks(blocks: BbCodeBlockNode[]): string {
  return blocks
    .map((b) => {
      if (b.type === "paragraph") return inlineToPlainText(b.children);
      if (b.type === "code") return b.code;
      if (b.type === "quote" || b.type === "spoiler") {
        return bbcodeToPlainTextFromBlocks(b.blocks);
      }
      return b.items.map(bbcodeToPlainTextFromBlocks).join(" ");
    })
    .join(" ");
}
