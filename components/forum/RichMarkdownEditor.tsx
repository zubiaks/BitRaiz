"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import {
  buildImageMarkdown,
  buildVideoMarkdown,
  insertAtCursor,
} from "@/lib/forum/editor";
import ClientMarkdownPreview from "./ClientMarkdownPreview";
import EmojiPickerPopover from "./EmojiPickerPopover";
import { getUnlockedSmileySmiles } from "@/lib/smiles";
import styles from "./RichMarkdownEditor.module.css";

type UploadResult = { url: string; key: string };

export type RichMarkdownEditorProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  minLength?: number;
  required?: boolean;
  uploadFile: (file: File) => Promise<UploadResult | null>;
  uploading?: number;
  uploadError?: string | null;
  onUploaded?: (key: string) => void;
  onUploadError?: (message: string) => void;
  onClearUploadError?: () => void;
};

const LANGUAGES = [
  "bash",
  "python",
  "javascript",
  "typescript",
  "sql",
  "nginx",
  "yaml",
  "json",
  "text",
];

function isInsideCodeBlock(source: string, offset: number): boolean {
  const lines = source.slice(0, offset).split("\n");
  let fence: string | null = null;

  for (const line of lines) {
    const match = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (!match) continue;
    const marker = match[1][0];
    if (!fence) fence = marker;
    else if (marker === fence) fence = null;
  }

  return fence !== null;
}

export default function RichMarkdownEditor({
  id,
  value,
  onChange,
  placeholder = "Escreve aqui…",
  rows = 8,
  maxLength,
  minLength,
  required,
  uploadFile,
  uploading = 0,
  uploadError,
  onUploaded,
  onUploadError,
  onClearUploadError,
}: RichMarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const codeMenuRef = useRef<HTMLDetailsElement | null>(null);
  const linkPopoverRef = useRef<HTMLDivElement | null>(null);
  const linkButtonRef = useRef<HTMLButtonElement | null>(null);
  const imagePopoverRef = useRef<HTMLDivElement | null>(null);
  const imageButtonRef = useRef<HTMLButtonElement | null>(null);
  const videoPopoverRef = useRef<HTMLDivElement | null>(null);
  const videoButtonRef = useRef<HTMLButtonElement | null>(null);
  const linkInputRef = useRef<HTMLInputElement | null>(null);
  const imageUrlInputRef = useRef<HTMLInputElement | null>(null);
  const videoUrlInputRef = useRef<HTMLInputElement | null>(null);
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const valueRef = useRef(value);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<"write" | "preview" | "split">("write");
  const [showLink, setShowLink] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [showImageUrl, setShowImageUrl] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [showVideoUrl, setShowVideoUrl] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [unlockedSmiles, _setUnlockedSmiles] = useState<string[]>(() =>
    getUnlockedSmileySmiles(),
  );

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    if (!showLink && !showImageUrl && !showVideoUrl) return;

    function closeOnOutside(event: PointerEvent) {
      const target = event.target as Node;
      const linkPopover = linkPopoverRef.current;
      const imagePopover = imagePopoverRef.current;
      const videoPopover = videoPopoverRef.current;
      const linkButton = linkButtonRef.current;
      const imageButton = imageButtonRef.current;
      const videoButton = videoButtonRef.current;

      const insideLinkPopover = linkPopover?.contains(target);
      const insideImagePopover = imagePopover?.contains(target);
      const insideVideoPopover = videoPopover?.contains(target);
      const insideLinkButton = linkButton?.contains(target);
      const insideImageButton = imageButton?.contains(target);
      const insideVideoButton = videoButton?.contains(target);

      if (showLink && !insideLinkPopover && !insideLinkButton) {
        setShowLink(false);
      }
      if (showImageUrl && !insideImagePopover && !insideImageButton) {
        setShowImageUrl(false);
      }
      if (showVideoUrl && !insideVideoPopover && !insideVideoButton) {
        setShowVideoUrl(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutside);
    return () => document.removeEventListener("pointerdown", closeOnOutside);
  }, [showLink, showImageUrl, showVideoUrl]);

  useEffect(() => {
    if (!showLink) return;
    linkInputRef.current?.focus();
    linkInputRef.current?.select();
  }, [showLink]);

  useEffect(() => {
    if (!showImageUrl) return;
    imageUrlInputRef.current?.focus();
    imageUrlInputRef.current?.select();
  }, [showImageUrl]);

  useEffect(() => {
    if (!showVideoUrl) return;
    videoUrlInputRef.current?.focus();
    videoUrlInputRef.current?.select();
  }, [showVideoUrl]);

  const applyEdit = useCallback(
    (next: string, start: number, end: number) => {
      valueRef.current = next;
      onChange(next);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(start, end);
      });
    },
    [onChange],
  );

  const insertText = useCallback(
    (insertion: string) => {
      const el = textareaRef.current;
      const current = valueRef.current;
      const start = el?.selectionStart ?? current.length;
      const end = el?.selectionEnd ?? current.length;
      const result = insertAtCursor(current, start, end, insertion);
      applyEdit(result.value, result.selectionStart, result.selectionEnd);
    },
    [applyEdit],
  );

  const applyWrap = useCallback(
    (open: string, close: string, placeholder: string) => {
      const el = textareaRef.current;
      const current = valueRef.current;
      const start = el?.selectionStart ?? current.length;
      const end = el?.selectionEnd ?? current.length;
      const selected = current.slice(start, end) || placeholder;
      const next = `${current.slice(0, start)}${open}${selected}${close}${current.slice(end)}`;
      const selectionStart = start + open.length;
      applyEdit(next, selectionStart, selectionStart + selected.length);
    },
    [applyEdit],
  );

  const applyLinePrefix = useCallback(
    (prefix: string) => {
      const el = textareaRef.current;
      const current = valueRef.current;
      const start = el?.selectionStart ?? current.length;
      const end = el?.selectionEnd ?? current.length;
      const lineStart = current.lastIndexOf("\n", start - 1) + 1;
      const newlineIndex = current.indexOf("\n", end);
      const lineEnd = newlineIndex === -1 ? current.length : newlineIndex;
      const selected = current.slice(lineStart, lineEnd);
      const prefixed = selected
        .split("\n")
        .map((line) => `${prefix}${line}`)
        .join("\n");
      const next =
        current.slice(0, lineStart) + prefixed + current.slice(lineEnd);
      applyEdit(next, lineStart + prefix.length, lineStart + prefixed.length);
    },
    [applyEdit],
  );

  const insertSpoiler = useCallback(() => {
    const el = textareaRef.current;
    const current = valueRef.current;
    const start = el?.selectionStart ?? current.length;
    const end = el?.selectionEnd ?? current.length;
    const selected = current.slice(start, end) || "conteúdo";
    const open = "<details>\n<summary>Ver spoiler</summary>\n\n";
    const close = "\n\n</details>";
    const next = `${current.slice(0, start)}${open}${selected}${close}${current.slice(end)}`;
    const selectionStart = start + open.length;
    applyEdit(next, selectionStart, selectionStart + selected.length);
  }, [applyEdit]);

  const insertCodeBlock = useCallback(
    (language: string) => {
      const el = textareaRef.current;
      const current = valueRef.current;
      const start = el?.selectionStart ?? current.length;
      const end = el?.selectionEnd ?? current.length;
      const selected = current.slice(start, end) || "código";
      const open = `\`\`\`${language}\n\n`;
      const close = "\n```";
      const next = `${current.slice(0, start)}${open}${selected}${close}${current.slice(end)}`;
      const selectionStart = start + open.length;
      applyEdit(next, selectionStart, selectionStart + selected.length);
      codeMenuRef.current?.removeAttribute("open");
    },
    [applyEdit],
  );

  const applyLink = useCallback(
    (rawUrl: string) => {
      const url = rawUrl.trim();
      if (!url) return;

      const el = textareaRef.current;
      const current = valueRef.current;
      const start = el?.selectionStart ?? current.length;
      const end = el?.selectionEnd ?? current.length;
      const selected = current.slice(start, end) || "texto";
      const next = `${current.slice(0, start)}[${selected}](${url})${current.slice(end)}`;
      const selectionStart = start + 1;
      applyEdit(next, selectionStart, selectionStart + selected.length);
      setShowLink(false);
      setLinkUrl("");
    },
    [applyEdit],
  );

  const applyImageUrl = useCallback(
    (rawUrl: string) => {
      const url = rawUrl.trim();
      if (!url) return;

      const el = textareaRef.current;
      const current = valueRef.current;
      const start = el?.selectionStart ?? current.length;
      const end = el?.selectionEnd ?? current.length;
      const markdown = buildImageMarkdown(url, "imagem");
      const next = `${current.slice(0, start)}${markdown}${current.slice(end)}`;
      const selectionStart = start + markdown.length;
      applyEdit(next, selectionStart, selectionStart);
      setShowImageUrl(false);
      setImageUrl("");
    },
    [applyEdit],
  );

  const applyVideoUrl = useCallback(
    (rawUrl: string) => {
      const url = rawUrl.trim();
      if (!url) return;

      const el = textareaRef.current;
      const current = valueRef.current;
      const start = el?.selectionStart ?? current.length;
      const end = el?.selectionEnd ?? current.length;
      const markdown = buildVideoMarkdown(url, "vídeo");
      const next = `${current.slice(0, start)}${markdown}${current.slice(end)}`;
      const selectionStart = start + markdown.length;
      applyEdit(next, selectionStart, selectionStart);
      setShowVideoUrl(false);
      setVideoUrl("");
    },
    [applyEdit],
  );

  async function insertFiles(files: FileList | null) {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;

    const images = list.filter((file) => file.type.startsWith("image/"));
    if (images.length !== list.length) {
      onUploadError?.("Só imagens são permitidas no upload de ficheiro.");
      return;
    }

    const el = textareaRef.current;
    const current = valueRef.current;
    let start = el?.selectionStart ?? current.length;
    let end = el?.selectionEnd ?? current.length;
    let value = current;
    let inserted = false;

    for (const file of images) {
      const result = await uploadFile(file);
      if (!result) continue;
      const markdown = buildImageMarkdown(result.url, "imagem");
      const insertion = insertAtCursor(value, start, end, markdown);
      value = insertion.value;
      start = insertion.selectionStart;
      end = insertion.selectionStart;
      onUploaded?.(result.key);
      inserted = true;
    }

    if (!inserted) return;

    valueRef.current = value;
    onChange(value);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start, end);
    });
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = event.clipboardData?.files;
    if (!files || files.length === 0) return;
    event.preventDefault();
    clearError();
    void insertFiles(files);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragging(true);
  }

  function handleDragLeave() {
    setDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    clearError();
    void insertFiles(event.dataTransfer.files);
  }

  function clearError() {
    onClearUploadError?.();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Tab") {
      const el = event.currentTarget;
      const offset = el.selectionStart ?? valueRef.current.length;
      if (isInsideCodeBlock(valueRef.current, offset)) {
        event.preventDefault();
        insertText("  ");
      }
      return;
    }

    if (!(event.metaKey || event.ctrlKey)) return;

    const key = event.key.toLowerCase();
    if (key === "b") {
      event.preventDefault();
      applyWrap("**", "**", "texto");
    } else if (key === "i") {
      event.preventDefault();
      applyWrap("*", "*", "texto");
    } else if (key === "e") {
      event.preventDefault();
      applyWrap("`", "`", "comando");
    } else if (key === "k") {
      event.preventDefault();
      setShowLink(true);
      requestAnimationFrame(() => linkInputRef.current?.focus());
    }
  }

  function handleEditorScroll() {
    const el = textareaRef.current;
    const preview = previewScrollRef.current;
    if (!el || !preview) return;
    preview.scrollTop = el.scrollTop;
    preview.scrollLeft = el.scrollLeft;
  }

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.toolbar}
        role="toolbar"
        aria-label="Formatação do texto"
      >
        <div className={styles.group}>
          <button
            type="button"
            className={styles.tool}
            title="Negrito (Ctrl+B)"
            aria-label="Negrito"
            onClick={() => applyWrap("**", "**", "texto")}
          >
            B
          </button>
          <button
            type="button"
            className={styles.tool}
            title="Itálico (Ctrl+I)"
            aria-label="Itálico"
            onClick={() => applyWrap("*", "*", "texto")}
          >
            I
          </button>
          <button
            type="button"
            className={styles.tool}
            title="Rasurado"
            aria-label="Rasurado"
            onClick={() => applyWrap("~~", "~~", "texto")}
          >
            S
          </button>
          <button
            type="button"
            className={styles.tool}
            title="Título (###)"
            aria-label="Título"
            onClick={() => applyLinePrefix("### ")}
          >
            H
          </button>
        </div>

        <span className={styles.divider} aria-hidden="true" />

        <div className={styles.group}>
          <button
            type="button"
            className={styles.tool}
            title="Lista com pontos"
            aria-label="Lista com pontos"
            onClick={() => applyLinePrefix("- ")}
          >
            •
          </button>
          <button
            type="button"
            className={styles.tool}
            title="Lista numerada"
            aria-label="Lista numerada"
            onClick={() => applyLinePrefix("1. ")}
          >
            1.
          </button>
          <button
            type="button"
            className={styles.tool}
            title="Citação"
            aria-label="Citação"
            onClick={() => applyLinePrefix("> ")}
          >
            “
          </button>
          <button
            type="button"
            className={styles.tool}
            title="Spoiler / detalhes"
            aria-label="Spoiler ou detalhes"
            onClick={insertSpoiler}
          >
            Spoiler
          </button>
        </div>

        <span className={styles.divider} aria-hidden="true" />

        <div className={styles.group}>
          <button
            type="button"
            className={styles.tool}
            title="Código em linha (Ctrl+E)"
            aria-label="Código em linha"
            onClick={() => applyWrap("`", "`", "comando")}
          >
            {"`"}
          </button>
          <details ref={codeMenuRef} className={styles.menu}>
            <summary
              className={styles.tool}
              title="Bloco de código"
              aria-label="Bloco de código"
            >
              {"{ }"}
            </summary>
            <div className={styles.menuList}>
              {LANGUAGES.map((language) => (
                <button
                  key={language}
                  type="button"
                  className={styles.menuItem}
                  onClick={() => insertCodeBlock(language)}
                >
                  {language}
                </button>
              ))}
            </div>
          </details>
        </div>

        <span className={styles.divider} aria-hidden="true" />

        <div className={styles.group}>
          <div className={styles.linkWrap}>
            <button
              ref={linkButtonRef}
              type="button"
              className={styles.tool}
              title="Ligação (Ctrl+K)"
              aria-label="Ligação"
              aria-expanded={showLink}
              onClick={() => setShowLink((value) => !value)}
            >
              Link
            </button>
            {showLink ? (
              <div
                ref={linkPopoverRef}
                className={styles.popover}
                role="group"
                aria-label="URL da ligação"
              >
                <label htmlFor="rich-link-url">URL</label>
                <input
                  id="rich-link-url"
                  ref={linkInputRef}
                  type="url"
                  value={linkUrl}
                  onChange={(event) => setLinkUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyLink(linkUrl);
                    }
                  }}
                  placeholder="https://..."
                />
                <div className={styles.popoverActions}>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => applyLink(linkUrl)}
                  >
                    Inserir
                  </button>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => {
                      setShowLink(false);
                      setLinkUrl("");
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className={styles.linkWrap}>
            <button
              ref={imageButtonRef}
              type="button"
              className={styles.tool}
              title="Imagem por URL"
              aria-label="Imagem por URL"
              aria-expanded={showImageUrl}
              onClick={() => setShowImageUrl((value) => !value)}
            >
              Img URL
            </button>
            {showImageUrl ? (
              <div
                ref={imagePopoverRef}
                className={styles.popover}
                role="group"
                aria-label="URL da imagem"
              >
                <label htmlFor="rich-image-url">URL da imagem</label>
                <input
                  id="rich-image-url"
                  ref={imageUrlInputRef}
                  type="url"
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyImageUrl(imageUrl);
                    }
                  }}
                  placeholder="https://exemplo.com/imagem.png"
                />
                <div className={styles.popoverActions}>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => applyImageUrl(imageUrl)}
                  >
                    Inserir
                  </button>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => {
                      setShowImageUrl(false);
                      setImageUrl("");
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className={styles.linkWrap}>
            <button
              ref={videoButtonRef}
              type="button"
              className={styles.tool}
              title="Vídeo por URL"
              aria-label="Vídeo por URL"
              aria-expanded={showVideoUrl}
              onClick={() => setShowVideoUrl((value) => !value)}
            >
              Vídeo
            </button>
            {showVideoUrl ? (
              <div
                ref={videoPopoverRef}
                className={styles.popover}
                role="group"
                aria-label="URL do vídeo"
              >
                <label htmlFor="rich-video-url">URL do vídeo</label>
                <input
                  id="rich-video-url"
                  ref={videoUrlInputRef}
                  type="url"
                  value={videoUrl}
                  onChange={(event) => setVideoUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyVideoUrl(videoUrl);
                    }
                  }}
                  placeholder="https://exemplo.com/video.mp4"
                />
                <div className={styles.popoverActions}>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => applyVideoUrl(videoUrl)}
                  >
                    Inserir
                  </button>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => {
                      setShowVideoUrl(false);
                      setVideoUrl("");
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className={styles.tool}
            title="Enviar imagem (arquivo)"
            aria-label="Enviar imagem"
            onClick={() => fileInputRef.current?.click()}
          >
            📎
          </button>
        </div>

        <EmojiPickerPopover onInsert={insertText} unlockedSmiles={unlockedSmiles} />

        <div className={styles.actions}>
          <div
            className={styles.viewSwitch}
            role="group"
            aria-label="Modo de visualização"
          >
            {(
              [
                ["write", "Escrever"],
                ["preview", "Pré-visualizar"],
                ["split", "Lado a lado"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={styles.viewButton}
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={mode === "split" ? styles.split : undefined}>
        {mode !== "preview" ? (
          <div
            className={styles.editorPane}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <textarea
              ref={textareaRef}
              id={id}
              name="body"
              value={value}
              onChange={(event) => {
                valueRef.current = event.target.value;
                onChange(event.target.value);
              }}
              onPaste={handlePaste}
              onScroll={mode === "split" ? handleEditorScroll : undefined}
              onKeyDown={handleKeyDown}
              rows={rows}
              maxLength={maxLength}
              minLength={minLength}
              required={required}
              placeholder={placeholder}
              className={styles.textarea}
            />
            {dragging ? (
              <div className={styles.dropOverlay} aria-hidden="true">
                Solte a imagem para anexar
              </div>
            ) : null}
          </div>
        ) : null}

        {mode !== "write" ? (
          <div className={styles.previewPane}>
            <div
              ref={previewScrollRef}
              className={styles.previewScroll}
              onScroll={
                mode === "split"
                  ? () => {
                      const el = textareaRef.current;
                      if (!el) return;
                      el.scrollTop = previewScrollRef.current?.scrollTop ?? 0;
                      el.scrollLeft = previewScrollRef.current?.scrollLeft ?? 0;
                    }
                  : undefined
              }
            >
              <div className={styles.preview}>
                <ClientMarkdownPreview source={value} />
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        style={{ display: "none" }}
        onChange={(event) => {
          clearError();
          void insertFiles(event.target.files);
          event.target.value = "";
        }}
      />

      {uploading > 0 ? (
        <p role="status" className={styles.status}>
          A enviar imagem…
        </p>
      ) : null}
      {uploadError ? (
        <p role="alert" className={styles.error}>
          {uploadError}{" "}
          <button
            type="button"
            className={styles.linkButton}
            onClick={clearError}
          >
            Fechar
          </button>
        </p>
      ) : null}
    </div>
  );
}
