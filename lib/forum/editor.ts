export type EditorRange = {
  start: number;
  end: number;
};

export type EditorResult = {
  value: string;
  selectionStart: number;
  selectionEnd: number;
};

export function insertAtCursor(
  body: string,
  start: number,
  end: number,
  insertion: string,
): EditorResult {
  return {
    value: `${body.slice(0, start)}${insertion}${body.slice(end)}`,
    selectionStart: start + insertion.length,
    selectionEnd: start + insertion.length,
  };
}

export function buildImageMarkdown(url: string, alt: string): string {
  const safeAlt = alt
    .replace(/[\r\n]+/g, " ")
    .slice(0, 200)
    .trim();
  return `![${safeAlt || "imagem"}](${url})`;
}

export function extractImageUrls(body: string): string[] {
  const urls: string[] = [];
  const pattern =
    /!\[[^\]]*\]\(\s*([^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(body)) !== null) {
    const url = match[1];
    if (url && !urls.includes(url)) urls.push(url);
  }
  return urls;
}

export function buildVideoMarkdown(url: string, alt: string): string {
  const safeAlt = alt
    .replace(/[\r\n]+/g, " ")
    .slice(0, 200)
    .trim();
  return `<video controls src="${url}" alt="${safeAlt || "vídeo"}" preload="metadata" playsinline style="max-width:100%;height:auto;border-radius:var(--radius-sm);border:1px solid var(--border);"></video>`;
}
