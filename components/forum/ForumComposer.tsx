// components/forum/ForumComposer.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  FORUM_CATEGORIES,
  FORUM_CATEGORY_LABELS,
  type ForumCategory,
} from "@/lib/forum/types";

export default function ForumComposer({
  defaultCategory = "redes",
}: {
  defaultCategory?: ForumCategory;
}) {
  const router = useRouter();
  const [category, setCategory] = useState<ForumCategory>(defaultCategory);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/forum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title,
          author: author || undefined,
          body,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        thread?: { slug: string };
      };
      if (!response.ok || !data.thread) {
        setError(data.error ?? "Não foi possível publicar o tópico.");
        return;
      }
      setTitle("");
      setBody("");
      setTags("");
      router.push(`/forum/${encodeURIComponent(data.thread.slug)}`);
      router.refresh();
    } catch {
      setError("Erro de rede ao publicar.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      style={{
        display: "grid",
        gap: "0.75rem",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        padding: "1rem",
      }}
    >
      <strong>Novo tópico para a turma</strong>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ForumCategory)}
          aria-label="Categoria"
        >
          {FORUM_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {FORUM_CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="O teu nome (opcional)"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
        />
        <input
          type="text"
          placeholder="Etiquetas (ex.: vlan, dns, ssh)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
      </div>
      <input
        type="text"
        placeholder="Título curto e objetivo"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <textarea
        rows={4}
        placeholder="Descreve o contexto, comandos testados ou saída do laboratório..."
        value={body}
        onChange={(e) => setBody(e.target.value)}
        required
      />
      {error ? <p role="alert">{error}</p> : null}
      <button type="submit" disabled={submitting}>
        {submitting ? "A publicar..." : "Publicar tópico"}
      </button>
    </form>
  );
}
