import { beforeEach, describe, expect, it } from "vitest";
import type { Dialect, QueryResult, SqlValue } from "@/lib/db/dialect";
import { PostgresForumStore } from "@/lib/forum/stores/postgres-store";

type ThreadRecord = {
  [key: string]: SqlValue;
  id: string;
  slug: string;
  category: string;
  title: string;
  body: string;
  author: string;
  author_id: string | null;
  tags: string;
  lab_href: string | null;
  resolved: boolean;
  created_at: string;
  updated_at: string;
  edited_at: string | null;
  deleted_by_author_at: string | null;
  vibe: string;
  node_id: string | null;
  pinned: boolean;
  locked: boolean;
};

type ReplyRecord = {
  [key: string]: SqlValue;
  id: string;
  thread_id: string;
  author: string;
  author_id: string | null;
  body: string;
  created_at: string;
};

function createMemoryDialect(queries?: string[]): Dialect {
  const threads: ThreadRecord[] = [];
  const replies: ReplyRecord[] = [];

  async function execQuery(
    sql: string,
    params: SqlValue[] = [],
  ): Promise<QueryResult> {
    queries?.push(sql);
    const normalized = sql.replace(/\s+/g, " ").trim().toLowerCase();

    if (normalized.startsWith("insert into forum_threads")) {
      const isExtended = params.length >= 13;
      const [
        id,
        slug,
        category,
        title,
        body,
        author,
        authorId,
        tagsJson,
        labHref,
        createdAt, // updatedAt — não usado no registro
        ,
        vibe,
        nodeId,
        pinned,
        locked,
      ] = params as SqlValue[];

      const record: ThreadRecord = {
        id: String(id ?? ""),
        slug: String(slug ?? ""),
        category: String(category ?? ""),
        title: String(title ?? ""),
        body: String(body ?? ""),
        author: String(author ?? ""),
        author_id: authorId == null ? null : String(authorId),
        tags: String(tagsJson ?? "[]"),
        lab_href: labHref == null ? null : String(labHref),
        resolved: false,
        created_at: String(createdAt ?? ""),
        updated_at: String(createdAt ?? ""),
        edited_at: null,
        deleted_by_author_at: null,
        vibe: isExtended ? String(vibe ?? "chat") : "chat",
        node_id: isExtended && nodeId != null ? String(nodeId) : null,
        pinned: isExtended ? Boolean(pinned) : false,
        locked: isExtended ? Boolean(locked) : false,
      };
      threads.push(record);
      return { rows: [record], rowCount: 1 };
    }

    if (normalized.startsWith("insert into forum_replies")) {
      const [id, threadId, author, authorId, body, createdAt] = params as [
        string,
        string,
        string,
        string | null,
        string,
        string,
      ];
      const record: ReplyRecord = {
        id,
        thread_id: threadId,
        author,
        author_id: authorId == null ? null : String(authorId),
        body,
        created_at: createdAt,
      };
      replies.push(record);
      return { rows: [record], rowCount: 1 };
    }

    if (
      normalized.startsWith("update forum_threads set resolved = not resolved")
    ) {
      const [updatedAt, slug] = params as [string, string];
      const thread = threads.find((t) => t.slug === slug);
      if (!thread) return { rows: [], rowCount: 0 };
      thread.resolved = !thread.resolved;
      thread.updated_at = updatedAt;
      return { rows: [{ id: thread.id }], rowCount: 1 };
    }

    if (normalized.startsWith("update forum_threads set updated_at")) {
      const [updatedAt, id] = params as [string, string];
      const thread = threads.find((t) => t.id === id);
      if (thread) thread.updated_at = updatedAt;
      return { rows: [], rowCount: thread ? 1 : 0 };
    }

    if (
      normalized.startsWith("select slug from forum_threads where slug = $1")
    ) {
      const [slug] = params as [string];
      const rows = threads
        .filter((t) => t.slug === slug)
        .map((t) => ({ slug: t.slug }));
      return { rows, rowCount: rows.length };
    }

    if (normalized.startsWith("select id from forum_threads where slug = $1")) {
      const [slug] = params as [string];
      const rows = threads
        .filter((t) => t.slug === slug)
        .map((t) => ({ id: t.id }));
      return { rows, rowCount: rows.length };
    }

    if (
      normalized.startsWith(
        "select id, locked from forum_threads where slug = $1",
      )
    ) {
      const [slug] = params as [string];
      const rows = threads
        .filter((t) => t.slug === slug)
        .map((t) => ({ id: t.id, locked: t.locked }));
      return { rows, rowCount: rows.length };
    }

    if (
      normalized.startsWith("select ") &&
      normalized.includes(" from forum_threads where slug = $1")
    ) {
      const [slug] = params as [string];
      const rows = threads.filter((t) => t.slug === slug);
      return { rows, rowCount: rows.length };
    }

    if (
      normalized.startsWith("select ") &&
      normalized.includes(" from forum_threads")
    ) {
      let result = [...threads];
      let paramIdx = 0;

      if (normalized.includes("category = $")) {
        const category = String(params[paramIdx++]);
        result = result.filter((t) => t.category === category);
      }
      if (normalized.includes("resolved = false")) {
        result = result.filter((t) => !t.resolved);
      }

      result.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return { rows: result, rowCount: result.length };
    }

    if (
      normalized.startsWith("select ") &&
      normalized.includes(" from forum_replies where thread_id in")
    ) {
      const ids = new Set(params.map(String));
      const rows = replies
        .filter((r) => ids.has(r.thread_id))
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      return { rows, rowCount: rows.length };
    }

    if (
      normalized.startsWith("select ") &&
      normalized.includes(" from forum_replies where thread_id = $1")
    ) {
      const [threadId] = params as [string];
      const rows = replies
        .filter((r) => r.thread_id === threadId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      return { rows, rowCount: rows.length };
    }

    return { rows: [], rowCount: 0 };
  }

  const dialect: Dialect = {
    kind: "postgres",
    query: execQuery,
    transaction: async (fn) => {
      const threadsSnapshot = threads.map((t) => ({ ...t }));
      const repliesSnapshot = replies.map((r) => ({ ...r }));
      try {
        return await fn(dialect);
      } catch (err) {
        threads.splice(0, threads.length, ...threadsSnapshot);
        replies.splice(0, replies.length, ...repliesSnapshot);
        throw err;
      }
    },
    close: async () => {},
  };

  return dialect;
}

describe("PostgresForumStore", () => {
  let store: PostgresForumStore;

  beforeEach(() => {
    store = new PostgresForumStore(createMemoryDialect());
  });

  it("valida título e corpo na criação de tópicos", async () => {
    await expect(
      store.createThread({
        title: "abc",
        body: "Descrição suficientemente longa para testar.",
        category: "ajuda",
      }),
    ).resolves.toEqual({
      ok: false,
      error: "O título deve ter pelo menos 5 caracteres.",
    });

    await expect(
      store.createThread({
        title: "Título válido",
        body: "curto",
        category: "ajuda",
      }),
    ).resolves.toEqual({
      ok: false,
      error: "A descrição deve ter pelo menos 10 caracteres.",
    });
  });

  it("cria tópico normalizando autor, etiquetas duplicadas, labHref e slugs repetidos", async () => {
    const first = await store.createThread({
      title: "DNS com dig e PTR",
      body: "Não consigo resolver o PTR no laboratório.",
      category: "ajuda",
      author: "  Ana  ",
      tags: ["DNS", "dns", "PTR"],
      labHref: "/laboratorios/redes/laboratorio-002-dns",
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect(first.thread.author).toBe("Ana");
    expect(first.thread.tags).toEqual(["DNS", "PTR"]);
    expect(first.thread.labHref).toBe(
      "/laboratorios/redes/laboratorio-002-dns",
    );
    expect(first.thread.resolved).toBe(false);

    const second = await store.createThread({
      title: "DNS com dig e PTR",
      body: "Segundo tópico com o mesmo título.",
      category: "ajuda",
      labHref: "https://exemplo.invalid/fora",
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;

    expect(second.thread.slug).not.toBe(first.thread.slug);
    expect(second.thread.labHref).toBeUndefined();
  });

  it("cria tópico com authorId e devolve no objeto do tópico", async () => {
    const created = await store.createThread({
      title: "Tópico com autor identificado",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Ana",
      authorId: "user-123",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.thread.authorId).toBe("user-123");
  });

  it("inclui author_id ao carregar tópicos e respostas", async () => {
    const queries: string[] = [];
    const recordingStore = new PostgresForumStore(createMemoryDialect(queries));

    const created = await recordingStore.createThread({
      title: "Tópico com respostas identificadas",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Ana",
      authorId: "user-123",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const replied = await recordingStore.addReply(created.thread.slug, {
      author: "Zubiaks",
      authorId: "user-456",
      body: "Resposta com autor identificado.",
    });
    expect(replied.ok).toBe(true);
    if (!replied.ok) return;

    const thread = await recordingStore.getThreadBySlug(created.thread.slug);
    expect(thread?.replies[0]?.authorId).toBe("user-456");

    const page = await recordingStore.listReplies(thread!.id, { pageSize: 10 });
    expect(page.replies[0]?.authorId).toBe("user-456");

    const replySelects = queries.filter(
      (q) =>
        q.toLowerCase().includes("from forum_replies") &&
        !q.toLowerCase().includes("count(*)"),
    );
    expect(replySelects.length).toBeGreaterThan(0);
    for (const sql of replySelects) {
      expect(sql.toLowerCase()).toContain("author_id");
    }
  });

  it("cria tópico sem authorId e devolve null", async () => {
    const created = await store.createThread({
      title: "Tópico sem autor identificado",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Ana",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.thread.authorId).toBeNull();
  });

  it("filtra por categoria, estado aberto e pesquisa textual incluindo respostas", async () => {
    const created = await store.createThread({
      title: "Permissões SSH em Ubuntu",
      body: "Erro ao ligar por chave pública.",
      category: "linux",
      author: "Bruno",
      tags: ["ssh", "chmod"],
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const replied = await store.addReply(created.thread.slug, {
      author: "Carla",
      body: "Verifica chmod 600 em ~/.ssh/authorized_keys.",
    });
    expect(replied.ok).toBe(true);

    const byCategory = await store.listThreads({ category: "linux" });
    expect(byCategory).toHaveLength(1);

    const byQuery = await store.listThreads({ q: "authorized_keys" });
    expect(byQuery).toHaveLength(1);
    expect(byQuery[0]?.slug).toBe(created.thread.slug);

    const toggled = await store.toggleResolved(created.thread.slug);
    expect(toggled?.resolved).toBe(true);

    const onlyOpen = await store.listThreads({ onlyOpen: true });
    expect(onlyOpen).toHaveLength(0);
  });

  it("devolve null ou erro quando o slug não existe", async () => {
    await expect(store.getThreadBySlug("inexistente")).resolves.toBeNull();
    await expect(store.toggleResolved("inexistente")).resolves.toBeNull();
    await expect(
      store.addReply("inexistente", { body: "Resposta válida." }),
    ).resolves.toEqual({
      ok: false,
      error: "Tópico não encontrado.",
    });
  });
});
