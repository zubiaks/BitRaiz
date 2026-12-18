"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import type { UserRole } from "@/lib/auth/permissions";
import { getComposerCapabilities } from "@/lib/forum/composer-profile";
import {
  FORUM_CATEGORIES,
  FORUM_CATEGORY_LABELS,
  FORUM_LIMITS,
  type ForumCategory,
} from "@/lib/forum/types";
import styles from "./Forum.module.css";

type NodeOption = {
  id: string;
  label: string;
  kind: "area" | "folder" | "subfolder";
  isLocked?: boolean;
};

type PostVibe = "chat" | "find" | "tip" | "challenge" | "retro";
type EditorMode = "split" | "write" | "preview";

type ForumComposerProps = {
  role?: UserRole;
  defaultCategory?: ForumCategory;
  nodeOptions?: readonly NodeOption[];
  defaultNodeId?: string;
};

type SnippetAction = {
  label: string;
  title: string;
  open: string;
  close: string;
  placeholder: string;
};

const DRAFT_STORAGE_KEY = "bitraiz:forum-composer-draft:v3";
const DRAFT_EVENT_NAME = "bitraiz:forum-composer-draft-change";

const VIBE_OPTIONS: ReadonlyArray<{ value: PostVibe; label: string }> = [
  { value: "chat", label: "Conversa" },
  { value: "find", label: "Achado" },
  { value: "tip", label: "Dica" },
  { value: "challenge", label: "Desafio" },
  { value: "retro", label: "Retro / Clássico" },
];

const CODE_LANGUAGES = ["bash", "json", "sql", "lua", "diff"] as const;

const COLOR_SWATCHES = [
  { label: "Azul", value: "#38bdf8" },
  { label: "Verde", value: "#4ade80" },
  { label: "Âmbar", value: "#fbbf24" },
  { label: "Rosa", value: "#f472b6" },
] as const;

const QUICK_TAGS = [
  "retro",
  "achados",
  "dicas",
  "desafios",
  "musica",
  "clips",
] as const;

const SNIPPETS: readonly SnippetAction[] = [
  {
    label: "B",
    title: "Negrito",
    open: "[b]",
    close: "[/b]",
    placeholder: "texto",
  },
  {
    label: "I",
    title: "Itálico",
    open: "[i]",
    close: "[/i]",
    placeholder: "texto",
  },
  {
    label: "U",
    title: "Sublinhado",
    open: "[u]",
    close: "[/u]",
    placeholder: "texto",
  },
  {
    label: "S",
    title: "Rasurado",
    open: "[s]",
    close: "[/s]",
    placeholder: "texto",
  },
  {
    label: "H2",
    title: "Título",
    open: "[h2]",
    close: "[/h2]",
    placeholder: "Secção",
  },
  {
    label: "Quote",
    title: "Citação",
    open: "[quote]\n",
    close: "\n[/quote]",
    placeholder: "citação",
  },
  {
    label: "Lista",
    title: "Lista",
    open: "[list]\n[*] ",
    close: "\n[/list]",
    placeholder: "item",
  },
  {
    label: "1. Lista",
    title: "Lista numerada",
    open: "[olist]\n[*] ",
    close: "\n[/olist]",
    placeholder: "passo",
  },
  {
    label: "Spoiler",
    title: "Spoiler",
    open: "[spoiler=Ver]\n",
    close: "\n[/spoiler]",
    placeholder: "segredo",
  },
  {
    label: "URL",
    title: "Ligação",
    open: "[url=https://]",
    close: "[/url]",
    placeholder: "link",
  },
  {
    label: "HR",
    title: "Separador",
    open: "\n[hr]\n",
    close: "",
    placeholder: "",
  },
];

const FUN_TEMPLATES: ReadonlyArray<{ label: string; content: string }> = [
  {
    label: "Achado da semana",
    content:
      "[h2]Olha o que encontrei[/h2]\n[tip]Vale a pena espreitar até ao fim.[/tip]\n[stream]https://youtu.be/dQw4w9WgXcQ[/stream]\n[b]O que mais curti:[/b] ",
  },
  {
    label: "Mini-desafio",
    content:
      "[h2]Quem resolve isto?[/h2]\n[list]\n[*] Regra 1:\n[*] Regra 2:\n[/list]\n[spoiler=A minha tentativa]ainda a pensar...[/spoiler]",
  },
];

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function sanitizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function toStreamEmbedUrl(rawUrl: string): string | null {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return null;

  try {
    const url = new URL(safe);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = url.pathname.replace(/^\/+/, "").split("/")[0];
      return id
        ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`
        : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = url.searchParams.get("v");
      if (v) {
        return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}`;
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" && parts[1]) {
        return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(parts[1])}`;
      }
    }

    if (host === "twitch.tv" || host === "clips.twitch.tv") {
      const parent =
        typeof window !== "undefined" && window.location.hostname
          ? window.location.hostname
          : "localhost";
      if (host === "clips.twitch.tv") {
        const slug = url.pathname.replace(/^\/+/, "").split("/")[0];
        return slug
          ? `https://clips.twitch.tv/embed?clip=${encodeURIComponent(slug)}&parent=${encodeURIComponent(parent)}`
          : null;
      }
      const channel = url.pathname.replace(/^\/+/, "").split("/")[0];
      return channel
        ? `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${encodeURIComponent(parent)}`
        : null;
    }

    if (host === "vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id
        ? `https://player.vimeo.com/video/${encodeURIComponent(id)}`
        : null;
    }

    return null;
  } catch {
    return null;
  }
}

function renderBbcodePreview(raw: string): string {
  let html = escapeHtml(raw);

  html = html.replace(/\[h2\]([\s\S]*?)\[\/h2\]/gi, "<h4>$1</h4>");
  html = html.replace(/\[hr\]/gi, "<hr />");
  html = html.replace(/\[b\]([\s\S]*?)\[\/b\]/gi, "<strong>$1</strong>");
  html = html.replace(/\[i\]([\s\S]*?)\[\/i\]/gi, "<em>$1</em>");
  html = html.replace(/\[u\]([\s\S]*?)\[\/u\]/gi, "<u>$1</u>");
  html = html.replace(/\[s\]([\s\S]*?)\[\/s\]/gi, "<del>$1</del>");
  html = html.replace(
    /\[color=(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)\]([\s\S]*?)\[\/color\]/gi,
    '<span style="color:$1">$2</span>',
  );
  html = html.replace(/\[code\]([\s\S]*?)\[\/code\]/gi, "<code>$1</code>");
  html = html.replace(
    /\[code=([a-z0-9_-]+)\]([\s\S]*?)\[\/code\]/gi,
    "<pre><strong>[$1]</strong>\n<code>$2</code></pre>",
  );
  html = html.replace(
    /\[quote\]([\s\S]*?)\[\/quote\]/gi,
    "<blockquote>$1</blockquote>",
  );
  html = html.replace(
    /\[(info|tip|warn)\]([\s\S]*?)\[\/\1\]/gi,
    '<div data-callout="$1"><strong>$1</strong>: $2</div>',
  );
  html = html.replace(
    /\[spoiler(?:=([^\]]+))?\]([\s\S]*?)\[\/spoiler\]/gi,
    (_m, label, content) =>
      `<details><summary>${label || "Spoiler"}</summary><div>${content}</div></details>`,
  );
  html = html.replace(
    /\[img(?:\s*=\s*(\d{2,4})x(\d{2,4}))?\]([\s\S]*?)\[\/img\]/gi,
    (_m, w, h, rawUrl) => {
      const safe = sanitizeHttpUrl(rawUrl.replaceAll("&amp;", "&"));
      if (!safe) return "<em>[Imagem inválida]</em>";
      const dims = w && h ? ` width="${w}" height="${h}"` : "";
      return `<img src="${escapeHtml(safe)}" alt="Imagem"${dims} style="max-width:100%;height:auto;border-radius:6px;display:block;margin:0.4rem 0;" />`;
    },
  );
  html = html.replace(/\[video\]([\s\S]*?)\[\/video\]/gi, (_m, rawUrl) => {
    const safe = sanitizeHttpUrl(rawUrl.replaceAll("&amp;", "&"));
    if (!safe) return "<em>[Vídeo inválido]</em>";
    return `<video controls preload="metadata" src="${escapeHtml(safe)}" style="max-width:100%;border-radius:6px;display:block;margin:0.4rem 0;"></video>`;
  });
  html = html.replace(/\[stream\]([\s\S]*?)\[\/stream\]/gi, (_m, rawUrl) => {
    const embed = toStreamEmbedUrl(rawUrl.replaceAll("&amp;", "&"));
    if (!embed) return "<em>[Stream não suportada]</em>";
    return `<div style="position:relative;aspect-ratio:16/9;max-width:100%;margin:0.4rem 0;"><iframe src="${escapeHtml(embed)}" title="Stream" loading="lazy" allowfullscreen style="width:100%;height:100%;border:0;border-radius:6px;"></iframe></div>`;
  });
  html = html.replace(
    /\[url=(https?:\/\/[^\s\]]+)\]([\s\S]*?)\[\/url\]/gi,
    '<a href="$1" rel="noopener noreferrer">$2</a>',
  );
  html = html.replace(/\[olist\]([\s\S]*?)\[\/olist\]/gi, "<ol>$1</ol>");
  html = html.replace(/\[list\]([\s\S]*?)\[\/list\]/gi, "<ul>$1</ul>");
  html = html.replace(/\[\*\]\s*/g, "<li>");
  html = html.replace(/\n/g, "<br />");

  return html;
}

function readStoredDraft(): {
  title: string;
  body: string;
  tagsText: string;
  vibe?: PostVibe;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      title?: string;
      body?: string;
      tagsText?: string;
      vibe?: PostVibe;
    };
    if (!parsed.body && !parsed.title) return null;
    return {
      title: parsed.title ?? "",
      body: parsed.body ?? "",
      tagsText: parsed.tagsText ?? "",
      vibe: parsed.vibe,
    };
  } catch {
    return null;
  }
}

function subscribeDraftStore(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === DRAFT_STORAGE_KEY || event.key === null) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(DRAFT_EVENT_NAME, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(DRAFT_EVENT_NAME, callback);
  };
}

function notifyDraftStoreChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(DRAFT_EVENT_NAME));
}

export default function ForumComposer({
  role = "member",
  defaultCategory = "redes",
  nodeOptions = [],
  defaultNodeId = "",
}: ForumComposerProps) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const caps = useMemo(() => getComposerCapabilities(role), [role]);
  const showAdvancedMedia = caps.tier !== "user";

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ForumCategory>(defaultCategory);
  const [nodeId, setNodeId] = useState(defaultNodeId);
  const [vibe, setVibe] = useState<PostVibe>("chat");
  const [tagsText, setTagsText] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaDims, setMediaDims] = useState("800x450");
  const [codeLang, setCodeLang] =
    useState<(typeof CODE_LANGUAGES)[number]>("bash");
  const [pinOnCreate, setPinOnCreate] = useState(false);
  const [lockOnCreate, setLockOnCreate] = useState(false);
  const [announceInStaff, setAnnounceInStaff] = useState(false);
  const [body, setBody] = useState("");
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [editorMode, setEditorMode] = useState<EditorMode>("split");
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [draftDismissed, setDraftDismissed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const hasDraftInStorage = useSyncExternalStore(
    subscribeDraftStore,
    () => Boolean(readStoredDraft()),
    () => false,
  );
  const hasSavedDraft = hasDraftInStorage && !draftDismissed;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (!title.trim() && !body.trim()) return;
        window.localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({ title, body, tagsText, vibe }),
        );
        setDraftSavedAt(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        );
        setDraftDismissed(false);
        notifyDraftStoreChange();
      } catch {
        // ignora
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [title, body, tagsText, vibe]);

  function restoreDraft() {
    const parsed = readStoredDraft();
    if (!parsed) return;
    pushUndo(body);
    setTitle(parsed.title);
    setBody(parsed.body);
    setTagsText(parsed.tagsText);
    if (parsed.vibe) setVibe(parsed.vibe);
    setDraftSavedAt("Rascunho restaurado");
    setDraftDismissed(true);
  }

  const previewHtml = useMemo(() => renderBbcodePreview(body), [body]);

  function pushUndo(current: string) {
    setUndoStack((prev) => [...prev.slice(-19), current]);
  }

  function handleUndo() {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setBody(last);
      return prev.slice(0, -1);
    });
  }

  function applySnippet(snippet: SnippetAction) {
    pushUndo(body);
    const el = textareaRef.current;
    if (!el) {
      setBody(
        (prev) =>
          `${prev}${snippet.open}${snippet.placeholder}${snippet.close}`,
      );
      return;
    }

    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const selected = body.slice(start, end) || snippet.placeholder;
    const next = `${body.slice(0, start)}${snippet.open}${selected}${snippet.close}${body.slice(end)}`;

    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + snippet.open.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  }

  function insertMedia(kind: "img" | "video" | "stream") {
    const url = mediaUrl.trim();
    if (!url) {
      setError("Cola primeiro um URL de imagem, vídeo ou stream.");
      return;
    }
    if (!sanitizeHttpUrl(url)) {
      setError("URL inválido: usa apenas http(s):// ou /...");
      return;
    }
    setError(null);
    pushUndo(body);

    let tag = `[${kind}]${url}[/${kind}]`;
    if (kind === "img" && showAdvancedMedia) {
      const m = mediaDims.trim().match(/^(\d{2,4})x(\d{2,4})$/i);
      tag = m ? `[img=${m[1]}x${m[2]}]${url}[/img]` : `[img]${url}[/img]`;
    }

    setBody((prev) => (prev.trim() ? `${prev.trim()}\n\n${tag}` : tag));
    setMediaUrl("");
  }

  function handleLocalFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError(
        "Pré-visualização local limitada a 2 MB; para ficheiros maiores usa URL.",
      );
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      pushUndo(body);
      const snippet = file.type.startsWith("video/")
        ? `\n\n[video]${result}[/video]`
        : `\n\n[img]${result}[/img]`;
      setBody((prev) => `${prev.trim()}${snippet}`);
      setStatusMsg(`Inserido "${file.name}" no rascunho.`);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function toggleTag(tag: string) {
    const current = tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase().slice(0, FORUM_LIMITS.tagMaxLength))
      .filter(Boolean);
    if (current.includes(tag)) {
      setTagsText(current.filter((t) => t !== tag).join(", "));
      return;
    }
    if (current.length >= FORUM_LIMITS.tagsMax) return;
    setTagsText([...current, tag].join(", "));
  }

  function clearDraft() {
    pushUndo(body);
    setTitle("");
    setBody("");
    setTagsText("");
    setMediaUrl("");
    setDraftSavedAt(null);
    setDraftDismissed(true);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      notifyDraftStoreChange();
    } catch {
      // ignora
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (cleanTitle.length < FORUM_LIMITS.titleMin) {
      setError(
        `O título precisa de pelo menos ${FORUM_LIMITS.titleMin} caracteres.`,
      );
      return;
    }
    if (cleanBody.length < FORUM_LIMITS.bodyMin) {
      setError(`Escreve pelo menos ${FORUM_LIMITS.bodyMin} caracteres.`);
      return;
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase().slice(0, FORUM_LIMITS.tagMaxLength))
      .filter(Boolean)
      .slice(0, FORUM_LIMITS.tagsMax);

    setSubmitting(true);
    try {
      const res = await fetch("/api/forum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cleanTitle,
          category,
          nodeId: nodeId || undefined,
          vibe,
          tags,
          body: cleanBody,
          ...(caps.canPinOrLock
            ? { pinned: pinOnCreate, locked: lockOnCreate }
            : {}),
          ...(caps.canStaffAnnounce ? { announceInStaff } : {}),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? `Erro ao publicar (${res.status}).`);
        return;
      }

      clearDraft();
      setStatusMsg("Publicado.");
      router.refresh();
    } catch {
      setError("Falha de rede ao publicar.");
    } finally {
      setSubmitting(false);
    }
  }

  const activeTags = new Set(
    tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
  );

  return (
    <section
      id="forum-composer"
      className={styles.composerBox}
      aria-label={caps.tier === "user" ? "Criar post" : "Novo tópico"}
    >
      <div className={styles.editorHeader}>
        <div>
          <strong>{caps.tier === "user" ? "Criar post" : "Novo tópico"}</strong>
          <span className={styles.tag} style={{ marginLeft: "0.5rem" }}>
            perfil: {caps.tier}
          </span>
          {draftSavedAt ? (
            <span className={styles.tag} style={{ marginLeft: "0.35rem" }}>
              {draftSavedAt}
            </span>
          ) : null}
          {hasSavedDraft && !body.trim() ? (
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSmall}`}
              style={{ marginLeft: "0.35rem" }}
              onClick={restoreDraft}
            >
              Restaurar rascunho
            </button>
          ) : null}
        </div>

        <div className={styles.tabs} role="tablist" aria-label="Modo">
          {(["split", "write", "preview"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={editorMode === mode}
              className={`${styles.btn} ${styles.btnSmall} ${editorMode === mode ? styles.btnPrimary : ""}`}
              onClick={() => setEditorMode(mode)}
            >
              {mode === "split"
                ? "Dividido"
                : mode === "write"
                  ? "Escrever"
                  : "Preview"}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className={styles.composerBox}
        style={{ marginTop: 0, border: 0, padding: 0 }}
      >
        <div className={styles.composerGrid}>
          <label>
            Título
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={FORUM_LIMITS.titleMax}
              placeholder="Ex.: O que andam a jogar este fim de semana?"
              className={styles.input}
              required
            />
          </label>

          <label>
            Secção
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ForumCategory)}
              className={styles.select}
            >
              {FORUM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {FORUM_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </label>

          <label>
            Vibe
            <select
              value={vibe}
              onChange={(e) => setVibe(e.target.value as PostVibe)}
              className={styles.select}
            >
              {VIBE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {nodeOptions.length > 0 ? (
            <label>
              Pasta / Subpasta
              <select
                value={nodeId}
                onChange={(e) => setNodeId(e.target.value)}
                className={styles.select}
              >
                <option value="">Padrão</option>
                {nodeOptions.map((opt) => (
                  <option key={opt.id} value={opt.id} disabled={opt.isLocked}>
                    {opt.label} {opt.isLocked ? "(Bloqueada)" : ""}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        <div className={styles.composerGrid}>
          <label>
            Mídia (imagem, vídeo ou stream)
            <input
              type="text"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://... YouTube, Twitch, Vimeo, .mp4, .png"
              className={styles.input}
            />
          </label>

          {showAdvancedMedia ? (
            <label>
              Tamanho [img]
              <input
                type="text"
                value={mediaDims}
                onChange={(e) => setMediaDims(e.target.value)}
                placeholder="800x450"
                className={styles.input}
              />
            </label>
          ) : null}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.35rem",
              alignItems: "flex-end",
            }}
          >
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSmall}`}
              onClick={() => insertMedia("img")}
            >
              + Img
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSmall}`}
              onClick={() => insertMedia("video")}
            >
              + Vídeo
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSmall}`}
              onClick={() => insertMedia("stream")}
            >
              + Stream
            </button>
            {showAdvancedMedia ? (
              <>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnSmall}`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Ficheiro
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/mp4,video/webm"
                  onChange={handleLocalFilePick}
                  style={{ display: "none" }}
                />
              </>
            ) : null}
          </div>
        </div>

        <div className={styles.tags}>
          {QUICK_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`${styles.tag} ${activeTags.has(tag) ? styles.filterActive : ""}`}
              onClick={() => toggleTag(tag)}
            >
              #{tag}
            </button>
          ))}
          <input
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="mais tags..."
            className={styles.input}
            style={{
              maxWidth: "14rem",
              padding: "0.18rem 0.45rem",
              fontSize: "0.8rem",
            }}
          />
        </div>

        <div className={styles.editorHeader}>
          <div className={styles.toolbarButtons}>
            {SNIPPETS.map((s) => (
              <button
                key={s.label}
                type="button"
                title={s.title}
                className={`${styles.btn} ${styles.btnSmall}`}
                onClick={() => applySnippet(s)}
              >
                {s.label}
              </button>
            ))}

            {COLOR_SWATCHES.map((swatch) => (
              <button
                key={swatch.value}
                type="button"
                title={`Cor ${swatch.label}`}
                className={`${styles.btn} ${styles.btnSmall}`}
                style={{ borderColor: swatch.value, color: swatch.value }}
                onClick={() =>
                  applySnippet({
                    label: "Color",
                    title: "Cor",
                    open: `[color=${swatch.value}]`,
                    close: "[/color]",
                    placeholder: "texto",
                  })
                }
              >
                A
              </button>
            ))}

            {caps.canCodeBlocks ? (
              <>
                <select
                  aria-label="Linguagem de código"
                  value={codeLang}
                  onChange={(e) =>
                    setCodeLang(
                      e.target.value as (typeof CODE_LANGUAGES)[number],
                    )
                  }
                  className={styles.select}
                  style={{
                    width: "auto",
                    padding: "0.22rem 0.45rem",
                    fontSize: "0.78rem",
                  }}
                >
                  {CODE_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnSmall}`}
                  onClick={() =>
                    applySnippet({
                      label: "Code",
                      title: "Código",
                      open: `[code=${codeLang}]\n`,
                      close: "\n[/code]",
                      placeholder: "código",
                    })
                  }
                >
                  + Código
                </button>
              </>
            ) : null}
          </div>

          <div className={styles.toolbarButtons}>
            {FUN_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                className={`${styles.btn} ${styles.btnSmall}`}
                onClick={() => {
                  pushUndo(body);
                  setBody((prev) =>
                    prev.trim()
                      ? `${prev.trim()}\n\n${tpl.content}`
                      : tpl.content,
                  );
                }}
              >
                + {tpl.label}
              </button>
            ))}
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSmall}`}
              onClick={handleUndo}
              disabled={undoStack.length === 0}
            >
              Anular
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSmall}`}
              onClick={clearDraft}
            >
              Limpar
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gap: "0.75rem",
            gridTemplateColumns:
              editorMode === "split"
                ? "repeat(auto-fit, minmax(260px, 1fr))"
                : "1fr",
          }}
        >
          {editorMode !== "preview" ? (
            <textarea
              ref={textareaRef}
              rows={10}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={FORUM_LIMITS.bodyMax}
              placeholder="Escreve à vontade, cola imagens, vídeos ou streams..."
              className={styles.textarea}
            />
          ) : null}

          {editorMode !== "write" ? (
            <div className={styles.previewBox}>
              <div
                dangerouslySetInnerHTML={{
                  __html: previewHtml || "<em>Nada para pré-visualizar.</em>",
                }}
              />
            </div>
          ) : null}
        </div>

        <div
          className={styles.editorHeader}
          style={{ borderBottom: 0, paddingBottom: 0 }}
        >
          <div className={styles.toolbarButtons}>
            {caps.canPinOrLock ? (
              <>
                <label
                  style={{
                    display: "inline-flex",
                    gap: "0.35rem",
                    alignItems: "center",
                    fontSize: "0.85rem",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={pinOnCreate}
                    onChange={(e) => setPinOnCreate(e.target.checked)}
                  />
                  Fixar
                </label>
                <label
                  style={{
                    display: "inline-flex",
                    gap: "0.35rem",
                    alignItems: "center",
                    fontSize: "0.85rem",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={lockOnCreate}
                    onChange={(e) => setLockOnCreate(e.target.checked)}
                  />
                  Bloquear
                </label>
              </>
            ) : null}
            {caps.canStaffAnnounce ? (
              <label
                style={{
                  display: "inline-flex",
                  gap: "0.35rem",
                  alignItems: "center",
                  fontSize: "0.85rem",
                }}
              >
                <input
                  type="checkbox"
                  checked={announceInStaff}
                  onChange={(e) => setAnnounceInStaff(e.target.checked)}
                />
                Registar em staff
              </label>
            ) : null}
          </div>

          <button
            type="submit"
            className={styles.btnPrimary}
            disabled={submitting}
          >
            {submitting
              ? "A publicar..."
              : caps.tier === "user"
                ? "Criar post"
                : "Publicar"}
          </button>
        </div>

        {error ? <p role="alert">{error}</p> : null}
        {statusMsg ? <p role="status">{statusMsg}</p> : null}
      </form>
    </section>
  );
}
