import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const virtualFiles = vi.hoisted(() => new Map<string, string>());
const forumDataFile = resolve(process.cwd(), ".data/forum-threads.json");

vi.mock("node:fs/promises", () => ({
  mkdir: vi.fn(async () => undefined),
  readFile: vi.fn(async (path: string) => {
    const content = virtualFiles.get(String(path));
    if (content === undefined) {
      const err = new Error("ENOENT") as NodeJS.ErrnoException;
      err.code = "ENOENT";
      throw err;
    }
    return content;
  }),
  writeFile: vi.fn(async (path: string, data: string) => {
    virtualFiles.set(String(path), data);
  }),
}));

import {
  addForumReply,
  createForumThread,
  getForumThreadBySlug,
  listForumThreads,
  resetForumStoreForTests,
  toggleForumThreadResolved,
} from "./store";
import { FORUM_LIMITS, SEED_FORUM_THREADS } from "./types";

describe("lib/forum/store", () => {
  beforeEach(() => {
    rmSync(forumDataFile, { force: true });
    virtualFiles.clear();
    resetForumStoreForTests();
    vi.clearAllMocks();
  });

  it("carrega as sementes iniciais quando o ficheiro ainda não existe", async () => {
    const threads = await listForumThreads();

    expect(threads).toHaveLength(SEED_FORUM_THREADS.length);
    expect(threads.map((t) => t.id)).toEqual(
      expect.arrayContaining(["seed-nginx-502", "seed-lab-dns"]),
    );
  });

  it("filtra tópicos por categoria, estado aberto e pesquisa textual", async () => {
    const redes = await listForumThreads({ category: "ajuda" });
    expect(redes.every((t) => t.category === "ajuda")).toBe(true);

    const abertos = await listForumThreads({ onlyOpen: true });
    expect(abertos.every((t) => !t.resolved)).toBe(true);

    const porTag = await listForumThreads({ q: "authorized_keys" });
    expect(porTag).toHaveLength(1);
    expect(porTag[0]?.slug).toBe("chaves-ssh-permissoes-vm");
  });

  it("filtra tópicos por prefixo (slug)", async () => {
    const criado = await createForumThread({
      title: "Tópico com prefixo de teste",
      body: "Corpo do tópico.",
      category: "ajuda",
      prefixId: "duvida",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const id = criado.thread.id;

    const porPrefixo = await listForumThreads({ prefix: "duvida" });
    expect(porPrefixo.some((t) => t.id === id)).toBe(true);
    expect(porPrefixo.every((t) => t.prefixId === "duvida")).toBe(true);

    const outro = await listForumThreads({ prefix: "bug" });
    expect(outro.some((t) => t.id === id)).toBe(false);
  });

  it("devolve null quando o slug não existe", async () => {
    await expect(getForumThreadBySlug("inexistente")).resolves.toBeNull();
  });

  it("valida título e corpo na criação de tópicos", async () => {
    const tituloCurto = await createForumThread({
      title: "DNS",
      body: "Descrição válida com mais de dez caracteres.",
      category: "ajuda",
    });
    expect(tituloCurto).toEqual({
      ok: false,
      error: "O título deve ter pelo menos 5 caracteres.",
    });

    const corpoCurto = await createForumThread({
      title: "Problema com DHCP",
      body: "curto",
      category: "ajuda",
    });
    expect(corpoCurto).toEqual({
      ok: false,
      error: "A descrição deve ter pelo menos 10 caracteres.",
    });
  });

  it("cria tópico normalizando autor, etiquetas duplicadas, labHref e slugs repetidos", async () => {
    const tagsInput = [
      " VLAN ",
      "vlan",
      "dns",
      "ssh",
      "linux",
      "routing",
      "ospf",
      "extra-ignorado",
    ];

    const primeiro = await createForumThread({
      title: "DHCP Relay entre VLANs",
      body: "Como validar o helper address no router da aula prática.",
      category: "ajuda",
      tags: tagsInput,
      labHref: "/laboratorios/redes/laboratorio-002-dns",
    });

    expect(primeiro.ok).toBe(true);
    if (!primeiro.ok) return;

    expect(primeiro.thread.author).toBe("Membro");
    expect(primeiro.thread.slug).toBe("dhcp-relay-entre-vlans");
    expect(primeiro.thread.tags).toHaveLength(FORUM_LIMITS.tagsMax);
    expect(primeiro.thread.labHref).toBe(
      "/laboratorios/redes/laboratorio-002-dns",
    );

    const segundo = await createForumThread({
      title: "DHCP Relay entre VLANs",
      body: "Segunda tentativa com o mesmo título para testar colisão de slug.",
      category: "ajuda",
      labHref: "https://exemplo.invalid/externo",
    });

    expect(segundo.ok).toBe(true);
    if (!segundo.ok) return;

    expect(segundo.thread.slug).not.toBe(primeiro.thread.slug);
    expect(segundo.thread.slug.startsWith("dhcp-relay-entre-vlans-")).toBe(
      true,
    );
    expect(segundo.thread.labHref).toBeUndefined();
  });

  it("adiciona respostas, inclui-as na pesquisa e alterna o estado resolvido", async () => {
    const respostaInvalida = await addForumReply(
      "arp-gratuito-e-conflitos-vlan",
      {
        body: "a",
      },
    );
    expect(respostaInvalida).toEqual({
      ok: false,
      error: "A resposta está vazia.",
    });

    const respostaSemTopico = await addForumReply("slug-inexistente", {
      body: "Resposta órfã",
    });
    expect(respostaSemTopico).toEqual({
      ok: false,
      error: "Tópico não encontrado.",
    });

    const adicionada = await addForumReply("resolver-conflito-merge-git", {
      author: "Inês",
      body: "Confirma também o arp -d no cliente antes de repetir o ping.",
    });
    expect(adicionada.ok).toBe(true);
    if (!adicionada.ok) return;

    expect(adicionada.thread.replies).toHaveLength(1);
    expect(adicionada.thread.replies[0]?.author).toBe("Inês");

    const encontrados = await listForumThreads({ q: "arp -d" });
    expect(
      encontrados.some((t) => t.slug === "resolver-conflito-merge-git"),
    ).toBe(true);

    const resolvido = await toggleForumThreadResolved(
      "resolver-conflito-merge-git",
    );
    expect(resolvido?.resolved).toBe(true);

    const reaberto = await toggleForumThreadResolved(
      "resolver-conflito-merge-git",
    );
    expect(reaberto?.resolved).toBe(false);

    await expect(
      toggleForumThreadResolved("slug-inexistente"),
    ).resolves.toBeNull();
  });

  it("recarrega do ficheiro persistido após resetForumStoreForTests", async () => {
    await createForumThread({
      title: "Persistência em disco do fórum",
      body: "Garante que o cache em memória volta a ler o JSON guardado.",
      category: "git",
      author: "Tiago",
    });

    resetForumStoreForTests();

    const thread = await getForumThreadBySlug("persistencia-em-disco-do-forum");
    expect(thread?.author).toBe("Tiago");
  });

  it("cria tópico com authorId e devolve no objeto do tópico", async () => {
    const criado = await createForumThread({
      title: "Tópico com autor identificado",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Ana",
      authorId: "user-123",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    expect(criado.thread.authorId).toBe("user-123");
  });

  it("cria tópico sem authorId e devolve null", async () => {
    const criado = await createForumThread({
      title: "Tópico sem autor identificado",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Ana",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    expect(criado.thread.authorId).toBeNull();
  });

  it("sementes não têm authorId (legacy)", async () => {
    const threads = await listForumThreads();
    const seed = threads.find((t) => t.id === "seed-arp");
    expect(seed?.authorId).toBeUndefined();
  });
});
